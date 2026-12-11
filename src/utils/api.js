import request from "./request.js";
import qs from "qs";
import configInfoStore from "../stores/config.js";

 // const baseUrl = 'http://127.0.0.1:8099'
const baseUrl = ''
// Tidal DASH 代理 URL
const tidalProxyUrl = '/api/proxy/tidal/direct?url='

/**
 * 获取全局下载格式设置（system.download.file.audio.format）
 * @returns {string} 格式值，未设置时返回空字符串
 */
function getDownloadFormat() {
    try {
        const store = configInfoStore()
        return store.getDownloadFormat || ''
    } catch (e) {
        return ''
    }
}

export { baseUrl }


const configUrl = "/api/config"
const musicUrl = "/api/music"
const downloadUrl = "/api/download"
const taskUrl = "/api/task"
const parserUrl = "/api/parser"
const plugUrl = "/api/plug"
const monitorUrl = "/api/monitor"
const expandUrl = "/api/expand/ali"


/**
 * 登录
 * @param username 用户名
 * @param password 密码
 * @returns {*}
 */
export function login(username,password) {
    return request({
        url: baseUrl +configUrl+ "/login" ,
        method: "post",
        data:{"username":username,"password":password,"device":"web"}
    });
}


/**
 * 登出 退出
 * @returns {*}
 */

export function logout(device) {
    return request({
        url: baseUrl +configUrl+ "/logout" ,
        method: "post",
        data:{"device":device}
    });
}


/**
 * 检查是否登录或者token是否超时
 * @returns {*}
 */
export function isLogin() {
    return request({
        url: baseUrl +configUrl + "/isLogin" ,
        method: "post"
    });
}

/**
 * 获取全部设置
 * @returns {*}
 */
export function getAllSet() {
    return request({
        url: baseUrl +configUrl+ "/getConfigList" ,
        method: "get"
    });
}

/**
 * 修改设置
 * @param configKey 设置唯一标识
 * @param configValue 需要修改的值
 * @returns {*}
 */
export function updateConfig(configKey,configValue) {
    return request({
        url: baseUrl  +configUrl+"/updateConfig" ,
        method: "post",
        data:{"configKey":configKey,"configValue":configValue}
    });
}


/**
 * 获取搜索条件（插件类型）
 * @returns {*}
 */
export function getAllOption() {
    return request({
        url: baseUrl +configUrl+"/getOption",
        method: "get"
    });
}

/**
 * 获取插件码率类型列表（下载管理高级操作 - 码率下拉）
 * @returns {*}
 */
export function getPlugBrTypeList() {
    return request({
        url: baseUrl + configUrl + "/getPlugBrTypeList",
        method: "get"
    });
}


/**
 * 搜索提示
 * @param plugName 插件类型  kw，qq，qqvip等
 * @param keyword 关键字
 */
export function searchTips(plugName,keyword) {
    return request({
        url: baseUrl +musicUrl+"/searchTips",
        method: "get",
        params:{"plugName":plugName,"keyword":keyword}
    });
}

/**
 * 获取歌曲播放链接
 */
export function getMusicUrl(data,brType) {
    data["brType"] = brType;
    const downloadFormat = getDownloadFormat();
    if (downloadFormat) data["downloadFormat"] = downloadFormat;
    return request({
        url: baseUrl +musicUrl+ "/getDownloadUrl",
        method: "post",
        data:data
    });
}
/**
 * 获取歌曲播放链接
 */
export function getLyric(id,plugName) {
    return request({
        url: baseUrl +musicUrl+ "/getLyric",
        method: "post",
        data: {"id":id,"plugName":plugName}
    });
}

/**
 * 根据歌手ID查询歌手信息和专辑信息
 */
export function getArtistInfo(id,plugName) {
    return request({
        url: baseUrl +musicUrl+ "/artistAlbumById",
        method: "get",
        params:{"id":id,"plugName":plugName},
    });
}
/**
 * 获取专辑信息
 */
export function getAlbumInfo(id,plugName) {
    return request({
        url: baseUrl +musicUrl+ "/albumInfoById",
        method: "get",
        params:{"id":id,"plugName":plugName},
    });
}




/**
 * 搜索歌曲专辑等整体搜索
 * @param plugName 插件类型  kw，qq，mg等
 * @param searType 详见判断
 * @param keyword 关键字
 * @param pageSize 页码最多不超30否则有问题
 * @param pageIndex 当前页
 * @returns {*}
 */
export function musicSearch(plugName,searType = "music",keyword,pageSize=20,pageIndex=1) {
    if (searType === "music"){
        return request({
            url: baseUrl + musicUrl+"/searchSong",
            method: "get",
            params:{"plugName":plugName,"keyword":keyword,"pageSize":pageSize,"pageIndex":pageIndex}

        });
    }else if (searType === "album"){
        return request({
            url: baseUrl + musicUrl+"/searchAlbum",
            method: "get",
            params:{"plugName":plugName,"keyword":keyword,"pageSize":pageSize,"pageIndex":pageIndex}

        });
    }else if (searType === "artist"){
        return request({
            url: baseUrl + musicUrl+"/searchArtist",
            method: "get",
            params:{"plugName":plugName,"keyword":keyword,"pageSize":pageSize,"pageIndex":pageIndex}

        });

    }else if (searType === "artistAllSong"){
        return request({
            url: baseUrl + musicUrl+"/searchArtist",
            method: "get",
            params:{"plugName":plugName,"keyword":keyword,"pageSize":pageSize,"pageIndex":pageIndex}

        });

    }
}

/**
 * 下载单曲
 * @param 下载的数据
 * @returns {*}
 */
export function musicDownload(data,brType) {
    data["brType"] = brType;
    const downloadFormat = getDownloadFormat();
    if (downloadFormat) data["downloadFormat"] = downloadFormat;
    return request({
        url: baseUrl +downloadUrl+ "/downloadSong",
        method: "post",
        data:data
    });
}

/**
 * 根据专辑ID下载专辑内所有歌曲
 */
export function musicDownloadAlbum(data) {
    const downloadFormat = getDownloadFormat();
    if (downloadFormat) data["downloadFormat"] = downloadFormat;
    return request({
        url: baseUrl +downloadUrl+ "/downloadAlbum",
        method: "post",
        data:data
    });
}

/**
 * 根据歌手ID下载全部专辑内的歌曲
 */
export function musicDownloadArtist(data) {
    const downloadFormat = getDownloadFormat();
    if (downloadFormat) data["downloadFormat"] = downloadFormat;
    return request({
        url: baseUrl +downloadUrl+ "/downloadArtistAlbum",
        method: "post",
        data:data
    });
}














/**
 * 单个删除
 * @param id
 * @returns {*}
 */
export  function delDownloadInfo(id) {
    return request({
        url: baseUrl +taskUrl+ "/del",
        method: "post",
        data:{"id":id}
    });
}

/**
 * 重新下载
 * @param id
 * @returns {*}
 */
export  function refreshStatus(id) {
    return request({
        url: baseUrl +taskUrl+ "/refreshTask",
        method: "post",
        data:{"id":id}
    });
}



/**
 * 获取服务器下载信息
 * @param downloadMusicname
 * @param downloadArtistname
 * @param downloadAlbumname
 * @param downloadType
 * @param audioBook
 * @param status
 * @param downloadTimeStart
 * @param downloadTimeEnd
 * @param pageSize
 * @param pageIndex
 * @returns {*}
 */
export function postDownloadInfo(downloadMusicname,downloadArtistname,downloadAlbumname,downloadType,status,downloadTimeStart,downloadTimeEnd,pageSize=20,pageIndex=1) {
    return request({
        url: baseUrl + taskUrl +"/list",
        method: "post",
        data: {"downloadMusicname":downloadMusicname,
            "downloadArtistname":downloadArtistname,
            "downloadAlbumname":downloadAlbumname,
            "downloadPlugName":downloadType,
            "downloadStatus":status,
            "downloadTimeStart":downloadTimeStart,
            "downloadTimeEnd":downloadTimeEnd,
            "pageSize":pageSize,
            "pageIndex":pageIndex
            }
    });
}





/**
 * 删除错误任务
 * @returns {*}
 */
export function delErrorTask() {
    return request({
        url: baseUrl + taskUrl+ "/delErrorTask",
        method: "get"
    });
}

/**
 * 删除成功任务
 * @returns {*}
 */
export function delSuccessTask() {
    return request({
        url: baseUrl + taskUrl+ "/delSuccessTask",
        method: "get"
    });
}

/**
 * 删除待下任务
 * @returns {*}
 */
export function delWaitingTask() {
    return request({
        url: baseUrl + taskUrl+"/delWaitingTask",
        method: "get"
    });
}

/**
 * 错误任务重新下载
 * @returns {*}
 */
export function againTask() {
    return request({
        url: baseUrl + taskUrl+"/againTask",
        method: "get"
    });
}

/**
 * 卡任务的时候用（刷新正在运行的任务）
 * @returns {*}
 */
export function refreshTask() {
    return request({
        url: baseUrl + taskUrl+"/refreshTask",
        method: "get"
    });
}

/**
 * 查询下载错误的任务的重新下载子任务信息 errorTaskRetry
 */
export function errorTaskRetry(id) {
    return request({
        url: baseUrl + taskUrl+"/errorTaskRetry",
        method: "post",
        data:{
            "id": id
        }
    });
}

/**
 * 高级操作：按自定义条件批量删除 / 重新下载
 * @param data {operationType:'delete'|'rewrite',
 *   可选条件字段(互相为并且关系)：
 *   downloadCreateTimeStart / downloadCreateTimeEnd / downloadPlugName / downloadBrType /
 *   downloadMusicname / downloadArtistname / downloadAlbumname / downloadStatus /
 *   downloadUpdateTimeStart / downloadUpdateTimeEnd
 * }
 * @returns {*}
 */
export function advancedTask(data) {
    return request({
        url: baseUrl + taskUrl + "/advancedTask",
        method: "post",
        data: data
    });
}


/**
 * 文本解析下载
 * @param text
 * @returns {*}
 */
export function downloadParserText(text) {
    const downloadFormat = getDownloadFormat();
    const data = {"text":text};
    if (downloadFormat) data["downloadFormat"] = downloadFormat;
    return request({
        url: baseUrl + downloadUrl+"/downloadParserText",
        method: "post",
        data: data
    });
}


/**
 *
 * @param url
 * @param isAudioBook
 * @param bookName
 * @param artist
 * @returns {*}
 */
export function parserUrlAndDownload(url,isAudioBook,bookName,artist) {
    const downloadFormat = getDownloadFormat();
    const data = {"url":url,"isAudioBook":isAudioBook,"bookName":bookName,"artist":artist};
    if (downloadFormat) data["downloadFormat"] = downloadFormat;
    return request({
        url: baseUrl +downloadUrl+ "/downloadParserUrl",
        method: "post",
        data: data
    });


}


/**
 * 获取后端版本号
 * @returns {*}
 */
export function getversion() {
    return request({
        url: baseUrl +configUrl+ "/version",
        method: "get"
    });

}




/**
 * 酷狗刷新token
 */
export function kgRefreshToken() {
    return request({
        url: baseUrl + plugUrl+"/kg/refreshToken",
        method: "get"
    });
}
/**
 * 酷狗签到
 */
export function kgSign() {
    return request({
        url: baseUrl +plugUrl+ "/kg/signIn",
        method: "get"
    });
}

/**
 * 获取酷狗Qr码
 */
export function getKgQrCode() {
    return request({
        url: baseUrl + plugUrl+"/kg/getQrImage",
        method: "get"
    });
}

/**
 * 获取酷狗二维码扫码状态
 */
export function getKgQrCodeStatus() {
    return request({
        url: baseUrl + plugUrl+"/kg/checkQrCodeStatus",
        method: "get"
    });
}

/**
 * 获取酷狗微信二维码
 */
export function getKgWxQrCode() {
    return request({
        url: baseUrl + plugUrl+"/kg/getWxQrImage",
        method: "get"
    });
}

/**
 * 获取酷狗微信二维码扫码状态
 */
export function getKgWxQrCodeStatus() {
    return request({
        url: baseUrl + plugUrl+"/kg/checkWxQrCodeStatus",
        method: "get"
    });
}

/**
 * 获取QQVIP微信二维码
 * @returns {*}
 */
export function getQQVipWechatQrCode() {
    return request({
        url: baseUrl + plugUrl+"/qqvip/getWechatQrImage",
        method: "get"
    });
}
/**
 * 获取QQVIP QQ登录二维码
 */
export function getQQVipQrCode() {
    return request({
        url: baseUrl + plugUrl+"/qqvip/getQrImage",
        method: "get"
    });
}

/**
 * 获得QQvip QQ二维码扫码状态
 */
export function getQQVipQrCodeStatus() {
    return request({
        url: baseUrl + plugUrl+"/qqvip/checkQrCodeStatus",
        method: "get"
    });
}

/**
 * 僧侯东刷新qqvip token
 */
export function refreshQQvipCookie() {
    return request({
        url: baseUrl + plugUrl+"/qqvip/refreshQQvipCookie",
        method: "get"
    });
}
/**
 * 上传json文件
 */
export function getUploadJsonFileUrl() {
    return baseUrl + configUrl+"/importSongList"
}

/**
 * 获取网速情况
 */
export function getNetSpeed() {
    return request({
        url: baseUrl + configUrl+"/getCurrentNetwork",
        method: "get"
    });
}

/**
 * 获取监听列表
 */
export function getMonitor() {
return request({
    url: baseUrl + monitorUrl+"/list",
    method: "get"
})
}

/**
 *新增监听
 */
export function addMonitor(data) {
    return request({
        url: baseUrl + monitorUrl+"/add",
        method: "post",
        data: data
    })
}

/**
 * 删除监听
 */
export function delListen(id) {
    return request({
        url: baseUrl + monitorUrl+"/delete",
        method: "post",
        headers: {
            'Content-Type': 'application/json'
        },
        data: {"id":id}
    })
}

/**
 * 获取歌单信息
 */
export function parserUrlInfo(url) {
    return request({
        url: baseUrl + parserUrl+"/parserUrlInfo",
        method: "post",
        headers: {
            'Content-Type': 'application/json'
        },
        data: {"url":url}
    })

}

/**
 * 获取阿里云盘授权码 URL
 * @returns {*}
 */
export function getAliyunAuthUrl() {
    return request({
        url: baseUrl + expandUrl + "/getAuthorizationCode",
        method: "post"
    });
}

/**
 * 获取确认授权码
 * @param code 授权码
 * @returns {*}
 */
export function saveAliyunAuthCode(code,code_verifier) {
    return request({
        url: baseUrl + expandUrl + "/getConfirmCode",
        method: "post",
        data: {"code": code,"code_verifier":code_verifier}
    });
}

/**
 * 检查 access_token 是否有效
 * @returns {*}
 */
export function checkAccessToken() {
    return request({
        url: baseUrl + expandUrl + "/checkAccessToken",
        method: "get"
    });
}

/**
 * 获取并设置用户信息
 * @returns {*}
 */
export function getAndSetUserInfo() {
    return request({
        url: baseUrl + expandUrl + "/getAndSetUserInfo",
        method: "get"
    });
}

/**
 * 检查文件夹路径
 * @param path 路径
 * @returns {*}
 */
export function checkFolder(path) {
    return request({
        url: baseUrl + expandUrl + "/checkFolder",
        method: "post",
        data: {"path": path}
    });
}

/**
 * 获取默认保存路径
 * @returns {*}
 */
export function getDefaultSavePath() {
    return request({
        url: baseUrl + expandUrl + "/getDefaultSavePath",
        method: "get"
    });
}

/**
 * 自动创建文件夹
 * @param path 路径
 * @returns {*}
 */
export function autoCreateFolder(path) {
    return request({
        url: baseUrl + expandUrl + "/autoCreateFolder",
        method: "post",
        data: {"path": path}
    });
}

/**
 * 全部歌曲扫描上传全量
 */
export function syncOnce() {
    return request({
        url: baseUrl + expandUrl + "/syncOnce",
        method: "get"
    });
}

/**
 * 增量上传
 */
export function incrementalSync() {
    return request({
        url: baseUrl + expandUrl + "/incrementalSync",
        method: "get"
    });
}

/**
 * 查询所有已上传的文件列表
 */
export function queryAllUploadFile() {
    return request({
        url: baseUrl + expandUrl + "/queryAllUploadFile",
        method: "get"
    });
}

/**
 * 查询所有已上传的文件列表树状展示
 */
export function queryAllUploadFileTree() {
    return request({
        url: baseUrl + expandUrl + "/queryAllUploadFileTree",
        method: "get"
    });
}

/**
 * 获取 Tidal DASH 代理 URL
 */
export function getTidalProxyUrl() {
    return tidalProxyUrl;
}

/**
 * Apple Music 播放地址：服务端解密后的明文 m4a（带 token 才能取）
 * <p>Apple 的 HLS 清单是 SAMPLE-AES(cbcs) + FairPlay，浏览器侧解不开，
 * 所以统一走服务端解密直链；固定用最低 AAC 档 aac-he(64kbps)，浏览器兼容性好、缓冲最快。</p>
 * @param adamId 歌曲 id
 * @param quality 音质，默认 aac-he
 * @returns {string} 完整请求地址
 */
export function getApplePlayUrl(adamId, quality = 'aac-he') {
    return baseUrl + plugUrl + "/apple/stream/decrypted?adamId="
        + encodeURIComponent(adamId) + "&quality=" + encodeURIComponent(quality);
}

/**
 * 带登录态拉取音频文件（Apple 解密直链需要 sqmusic 请求头，audio 标签做不到）
 * @param url 音频地址
 * @returns {*} axios 响应，response.data 为 Blob
 */
export function fetchAudioBlob(url) {
    return request({
        url: url,
        method: "get",
        responseType: "blob"
    });
}

/**
 * Apple 插件登录态
 */
export function getAppleLoginStatus() {
    return request({
        url: baseUrl + plugUrl + "/apple/getLoginStatus",
        method: "get"
    });
}

/**
 * Apple wrapper 运行状态（登录态、容器脚本状态、接口探活、数据卷目录）
 */
export function getAppleWrapperStatus() {
    return request({
        url: baseUrl + plugUrl + "/apple/status",
        method: "get"
    });
}

/**
 * Apple token 信息（临时 dev token 与长期 music token）
 */
export function getAppleToken() {
    return request({
        url: baseUrl + plugUrl + "/apple/getToken",
        method: "get"
    });
}

/**
 * Apple 插件登录（账号密码可空，取服务端已保存配置）
 */
export function appleLogin(data) {
    return request({
        url: baseUrl + plugUrl + "/apple/login",
        method: "post",
        data: data || {}
    });
}

/**
 * 提交 Apple 2FA 验证码
 */
export function appleVerifyCode(code) {
    return request({
        url: baseUrl + plugUrl + "/apple/verifyCode",
        method: "post",
        data: { "code": code }
    });
}
