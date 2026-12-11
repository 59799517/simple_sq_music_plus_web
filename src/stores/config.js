import { defineStore } from "pinia"

const configInfoStore = defineStore('configInfo', {
    state: () => ({
        data: [],
        option: [],
        version: '',
        uiversion: '',
        showPlayButton: false,
        float_bottom: 50,
        float_left:300 ,
        motionPosition: {
            x: 0,
            y: 0
        }

    }),
    getters: {
        getData: (state) => state.data,
        getOption: (state) => state.option,
        getDownloadFormat: (state) => {
            const item = state.data.find(item => item.configKey === 'system.download.file.audio.format')
            return item ? item.configValue : ''
        }
    },
    actions: {
        setData(data) {
            this.data = data
            //找到播放按钮设置
            this.showPlayButton = this.data.find(item => item.configKey === 'system.show.play.url')?.configValue === 'true'
            console.log('播放按钮是否显示',this.showPlayButton)

        },
        setOption(option) {
            const options = Array.isArray(option) ? [...option] : []
            // 后端插件选项目前没有注册 apple（搜索接口本身已支持），前端补上，
            // 后续后端下发 apple 时不重复追加。
            if (!options.some(item => item && item.value === 'apple')) {
                options.push({ label: 'Apple Music', value: 'apple', desc: '需要服务端已配置 Apple 登录态' })
            }
            this.option = options
        },
        setVersion(version) {
            this.version = version
        },
        setUiVersion(version) {
            this.uiversion = version
        },
        clearData() {
            this.data = []
        },
        clearOption() {
            this.option = []
        },
        clearVersion() {
            this.version = ''
        },
        setMotionPosition(position) {
            this.motionPosition = position
        }
    },
    persist: true,
})

export default configInfoStore