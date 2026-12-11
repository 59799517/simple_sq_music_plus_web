import { defineStore } from "pinia"
import {inject,watch } from 'vue'
import {getLyric, getMusicUrl, getApplePlayUrl, fetchAudioBlob} from "../utils/api.js";


import configInfoStore from "./config.js";


let playerData = inject("playerData");

// Apple 解密流是带 token 取的，audio 标签没法带请求头，只能先取成 Blob 再给本地地址。
// 用模块变量存，避免被 pinia 持久化到 localStorage（blob: 地址刷新后就失效）。
let appleObjectUrl = null;
const revokeAppleObjectUrl = () => {
    if (appleObjectUrl) {
        URL.revokeObjectURL(appleObjectUrl);
        appleObjectUrl = null;
    }
};

export const usePlayListStore = defineStore("playList", {
    persist: {
        key: "playList",
        storage: localStorage,
        paths: [
            "playList",
            "playIndex",
            "albumName",
            "albumid",
            "artistName",
            "artistids",
            "brTypes",
            "duration",
            "id",
            "lyric",
            "lyricId",
            "name",
            "pic",
            "plugName",
            "isPlaying",
            "currentTime",
            "totalTime",
            "musicUrl",
            "volume",
            "playbackRate",
            "otherData"
            // 注意：audioElement 不应该被持久化
        ]
    },
    state: () => ({
    playList: [],
    playIndex:0,
    albumName: "",
    albumid: "",
    artistName: [],
    artistids: [],
    brTypes: [],
    duration: "",
    id: "",
    lyric: "",
    lyricId: "",
    name: "",
    pic: "",
    plugName: "",
    otherData: null,  // 其他数据，如 DASH 流的 urlType
    isPlaying: false, // 是否正在播放
    currentTime: 0,   // 当前播放时间
    totalTime: 0,     // 总时间
    musicUrl: "",     // 当前歌曲的播放链接
    volume: 0.7,      // 音量 (0-1)
    playbackRate: 1,  // 播放速度
    shouldAutoPlay: false // 是否应该自动播放（用于组件挂载后播放）
  }),
    getters: {
    getPlayId() {
        return this.playList[this.playIndex].id
    },
    },
    actions: {
        pushPlayList(data) {
            //找到历史播放歌曲是否有一样的如果有则删除掉
            let isHave = this.playList.findIndex(item => item.id === data.id)
            if (isHave !== -1) {
                this.playList.splice(isHave, 1)
            }
            this.playList.push(data)
            this.playIndex = this.playList.length-1
        },
        async pushPlayListAndPlay(data) {
            // Apple 不走通用 getMusicUrl：后端返回的是加密 HLS，浏览器解不开。
            // 这里直接入队，由 fetchMusicUrl 走服务端解密直链，避免多一次无用的清单解析。
            if (data.plugName === "apple") {
                this.pushPlayList(data)
                this.playIndex = this.playList.length-1
                this.setPlayIndex(this.playIndex)
                return true
            }
            // 先尝试获取播放链接，如果失败则不加入播放队列
            try {
                const response = await getMusicUrl(data, data.brTypes[0]);
                if (response.data.code === 200) {
                    this.pushPlayList(data)
                    this.playIndex = this.playList.length-1
                    this.setPlayIndex(this.playIndex)
                } else {
                    console.error("获取播放链接失败:", response.data.msg);
                    window.$message.error("获取播放链接失败: " + response.data.msg);
                    return false; // 返回失败状态
                }
            } catch (error) {
                console.error("获取播放链接时发生错误:", error);
                window.$message.error("获取播放链接时发生错误");
                return false; // 返回失败状态
            }
        },
        clearPlayList() {
            revokeAppleObjectUrl()
            this.playList = []
            this.playIndex = 0
        },
        // 删除指定索引的歌曲
        removeSong(index) {
            if (index >= 0 && index < this.playList.length) {
                this.playList.splice(index, 1)
                // 如果删除后播放列表为空，重置索引
                if (this.playList.length === 0) {
                    this.playIndex = -1
                } else if (this.playIndex >= this.playList.length) {
                    // 如果当前索引超出范围，调整为最后一个有效索引
                    this.playIndex = this.playList.length - 1
                }
            }
        },
        setPlayIndex(index) {
            //判断索引是否存在
            if (this.playList[index]) {
                this.playIndex = index
                let nowPlay = this.playList[index];
                this.albumName = nowPlay.albumName;
                this.albumid = nowPlay.albumid;
                this.artistName = nowPlay.artistName;
                this.artistids = nowPlay.artistids;
                this.brTypes = nowPlay.brTypes;
                this.duration = nowPlay.duration;
                this.id = nowPlay.id;
                this.lyric = nowPlay.lyric;
                this.lyricId = nowPlay.lyricId;
                this.name = nowPlay.name;
                this.pic = nowPlay.pic;
                this.plugName = nowPlay.plugName;
                this.otherData = nowPlay.otherData || null;  // 保存 otherData

                // 获取播放链接
                this.fetchMusicUrl(nowPlay);
            }
        },
        // 设置播放状态
        setIsPlaying(status) {
            this.isPlaying = status;
        },
        // 设置当前播放时间
        setCurrentTime(time) {
            this.currentTime = time;
        },
        // 设置总时间
        setTotalTime(time) {
            this.totalTime = time;
        },
        // 播放上一曲
        playPrevious() {
            if (this.playList.length > 0) {
                let newIndex = this.playIndex - 1;
                if (newIndex < 0) {
                    newIndex = this.playList.length - 1; // 循环到最后一首
                }
                this.setPlayIndex(newIndex);
            }
        },
        // 播放下一曲
        playNext() {
            if (this.playList.length > 0) {
                let newIndex = this.playIndex + 1;
                if (newIndex >= this.playList.length) {
                    newIndex = 0; // 循环到第一首
                }
                this.setPlayIndex(newIndex);
            }
        },

        // 获取歌曲播放链接
        async fetchMusicUrl(songData) {
            // Apple 不走通用 getMusicUrl：后端返回的是加密 HLS，浏览器侧解不开
            if (songData.plugName === "apple") {
                await this.fetchAppleMusicUrl(songData);
                return;
            }
            try {
                // 使用歌曲数据和插件名称调用getMusicUrl
                // 修复参数传递，确保传入正确的参数
                const response = await getMusicUrl(songData, songData.brTypes[0]);
                if (response.data.code === 200) {
                    this.musicUrl = response.data.data.url;
                    console.log('✅ 获取到 musicUrl:', this.musicUrl ? '有值' : '空值');

                    // 保存 otherData（如 DASH 流的 urlType）
                    if (response.data.data.otherData) {
                        console.log('✅ 获取到 otherData:', response.data.data.otherData);
                        this.otherData = response.data.data.otherData;
                        // 同时更新播放列表中的歌曲数据
                        const index = this.playList.findIndex(item => item.id === songData.id);
                        if (index !== -1) {
                            this.playList[index].otherData = response.data.data.otherData;
                            console.log('✅ 已更新播放列表中的 otherData');
                        }
                    } else {
                        console.warn('⚠️ API 返回中没有 otherData');
                    }
                    console.log("获取播放链接成功:", this.musicUrl);
                    this.fetchLyric(songData);
                    // 设置自动播放标志，但不立即初始化音频
                    this.shouldAutoPlay = true;
                } else {
                    console.error("获取播放链接失败:", response.data.msg);
                    window.$message.error("获取播放链接失败: " + response.data.msg);
                }
            } catch (error) {
                console.error("获取播放链接时发生错误:", error);
                window.$message.error("获取播放链接时发生错误");
            }
        },
        // Apple 播放：解密直链要带 sqmusic 请求头，audio 标签做不到，先取成 Blob 再转成本地地址
        async fetchAppleMusicUrl(songData) {
            if (!songData.id) {
                window.$message.error("Apple 歌曲 id 为空，无法播放");
                return;
            }
            // 固定最低 AAC 档 aac-he(64kbps)：浏览器通吃，体积最小，缓冲最快
            const playUrl = getApplePlayUrl(songData.id, "aac-he");
            try {
                window.$message.info("Apple Music 正在缓冲，请稍候…");
                const response = await fetchAudioBlob(playUrl);
                let blob = response.data;
                // 后端失败时响应体是 JSON 错误说明，不是音频
                if (blob && blob.type && blob.type.includes("application/json")) {
                    const text = await blob.text();
                    let msg = text;
                    try {
                        msg = JSON.parse(text).msg || text;
                    } catch (e) {
                        // JSON 解析不了就原样展示
                    }
                    throw new Error(msg);
                }
                if (!blob || blob.size === 0) {
                    throw new Error("音频文件为空");
                }
                revokeAppleObjectUrl();
                appleObjectUrl = URL.createObjectURL(blob);
                this.musicUrl = appleObjectUrl;
                this.otherData = {
                    ...(this.otherData || {}),
                    urlType: "APPLE_PROGRESSIVE",
                    applePlayUrl: playUrl
                };
                const index = this.playList.findIndex(item => item.id === songData.id);
                if (index !== -1) {
                    this.playList[index].otherData = this.otherData;
                }
                this.fetchLyric(songData);
                this.shouldAutoPlay = true;
            } catch (error) {
                console.error("Apple Music 缓冲失败:", error);
                // 请求层的拦截器已经弹过网络/鉴权错误，这里只补业务错误
                if (!error.response) {
                    window.$message.error("Apple Music 播放失败：" + (error.message || "未知错误"));
                }
                this.shouldAutoPlay = false;
            }
        },
        // 歌词：普通链路与 Apple 链路共用
        fetchLyric(songData) {
            getLyric(songData.id, songData.plugName).then(getLyricdata => {
                if (getLyricdata.data.code === 200){
                    console.log("歌词获取成功");
                    console.log(getLyricdata.data.msg)
                    const index = this.playList.findIndex(item => item.id === songData.id);
                    if (index !== -1) {
                        this.playList[index].lyric = getLyricdata.data.msg;
                    }
                    if (this.id ===songData.id){
                        this.lyric = getLyricdata.data.msg;
                    }
                }
            });
        },
        // 播放（现在由Home.vue控制）
        play() {
            this.isPlaying = true;
        },
        // 暂停（现在由Home.vue控制）
        pause() {
            this.isPlaying = false;
        },
        // 切换播放/暂停状态（现在由Home.vue控制）
        togglePlay() {
            this.isPlaying = !this.isPlaying;
        },
        // 设置音量
        setVolume(volume) {
            this.volume = volume;
        },
        // 设置音乐 URL
        setMusicUrl(url) {
            this.musicUrl = url;
        },
        // 设置播放速度
        setPlaybackRate(rate) {
            this.playbackRate = rate;
        },
        // 跳转到指定时间（现在由Home.vue控制）
        seekTo(time) {
            this.currentTime = time;
        },
        // 清理播放器资源（不再需要）
        destroy() {
            // 不再需要清理音频元素
        }
      },
})

export default usePlayListStore