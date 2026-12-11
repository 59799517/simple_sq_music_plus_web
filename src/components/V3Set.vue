<script setup>
import {
  getAllSet,
  updateConfig,
  logout,
  getQQVipQrCode,
  getKgQrCode,
  getKgWxQrCode,
  refreshQQvipCookie,
  getKgWxQrCodeStatus,
  getKgQrCodeStatus,
  kgRefreshToken,
  kgSign,
  getQQVipQrCodeStatus,
  getUploadJsonFileUrl,
  getAllOption,
  getQQVipWechatQrCode,
  appleLogin,
  appleVerifyCode,
  getAppleLoginStatus,
  getAppleWrapperStatus,
  getAppleToken
} from "../utils/api.js"; //引入仓库
import Cookies from 'js-cookie';
import { inject, ref, onMounted, computed } from 'vue';

import userInfoStore from "../stores/user";
import configInfoStore from "../stores/config";
import {storeToRefs} from "pinia";
const stuserInfoStore = userInfoStore();
const stconfigInfoStore =configInfoStore()
const { loginDevice,username, token } = storeToRefs(stuserInfoStore); // 响应式

// 注入切换主题方法
const changetheme = inject("changetheme");

// ==================== Apple Music 登录与诊断 ====================
const appleActions = [
  { key: 'login', title: '点击登录', caption: '使用服务端已保存的账号' },
  { key: 'status', title: '登录状态', caption: '当前账号与登录进度' },
  { key: 'token', title: 'Token 信息', caption: '临时 / 长期凭证' },
  { key: 'wrapper', title: 'Wrapper 信息', caption: '服务探活与数据卷' }
]
const appleRequests = {
  login: () => appleLogin({}),
  status: getAppleLoginStatus,
  token: getAppleToken,
  wrapper: getAppleWrapperStatus
}
const appleLoading = ref({ login: false, status: false, token: false, wrapper: false })
const appleResults = ref({ login: null, status: null, token: null, wrapper: null })
const appleRevealed = ref({})
const appleLogExpanded = ref({ login: false, status: false, wrapper: false })

// 点击登录后弹出的 2FA 验证码输入框
const appleCodeModalShow = ref(false)
const appleCodeValue = ref('')
const appleCodeLoading = ref(false)

const appleVisibleResults = computed(() =>
    appleActions.filter(action => appleResults.value[action.key])
        .map(action => ({ ...action, result: appleResults.value[action.key] }))
)
const appleBadge = computed(() => {
  const data = appleResults.value.status?.data
      || appleResults.value.wrapper?.data
      || appleResults.value.login?.data
  if (!data) return null
  return {
    loggedIn: !!data.loggedIn,
    needsCode: !!data.needsCode,
    serviceOk: data.serviceOk === undefined ? null : !!data.serviceOk
  }
})

// token 默认脱敏展示，点「显示」才展开原文
const appleMask = (value) => {
  if (!value) return '—'
  const text = String(value)
  if (text.length <= 16) return text.slice(0, 4) + '••••' + text.slice(-4)
  return text.slice(0, 10) + '••••••••••••' + text.slice(-6)
}
const appleToggleReveal = (key) => {
  appleRevealed.value[key] = !appleRevealed.value[key]
}
const appleToggleLog = (key) => {
  appleLogExpanded.value[key] = !appleLogExpanded.value[key]
}
const appleFormatTime = (timestamp) =>
    new Date(timestamp).toLocaleTimeString('zh-CN', { hour12: false })
const appleFormatRemain = (seconds) => {
  if (seconds === null || seconds === undefined) return '—'
  if (seconds < 0) return '已过期'
  if (seconds < 3600) return Math.floor(seconds / 60) + ' 分钟'
  if (seconds < 86400) return (seconds / 3600).toFixed(1) + ' 小时'
  return (seconds / 86400).toFixed(1) + ' 天'
}

const appleInfoRows = (data, kind) => {
  if (!data) return []
  let rows
  if (kind === 'wrapper') {
    rows = [
      ['服务状态', data.serviceOk ? '可达' : '不可达'],
      ['服务地址', data.serviceUrl],
      ['可服务地区', Array.isArray(data.regions) ? data.regions.join('、') : data.regions],
      ['数据目录', data.dataDir],
      ['登录脚本', data.loginState],
      ['待执行命令', data.command]
    ]
  } else if (kind === 'login') {
    rows = [
      ['本次执行', data.ok ? '正常' : '异常'],
      ['已登录', data.loggedIn ? '是' : '否'],
      ['等待验证码', data.needCode ? '是' : '否'],
      ['等待执行登录', data.needRestart ? '是' : '否']
    ]
  } else {
    rows = [
      ['登录状态', data.loggedIn ? '已登录' : '未登录'],
      ['等待验证码', data.needsCode ? '是' : '否'],
      ['登录脚本', data.loginState],
      ['验证码文件', data.twofaFilePending ? '存在' : '无'],
      ['登录请求', data.loginPending ? '待执行' : '无']
    ]
  }
  return rows.map(([label, value]) => ({
    label,
    value: value === null || value === undefined || value === '' ? '—' : String(value)
  }))
}

const appleCopy = async (text, label) => {
  try {
    await navigator.clipboard.writeText(text)
    window.$message.success(label + '已复制')
  } catch (e) {
    window.$message.error('复制失败，请手动选择文本')
  }
}

const runAppleAction = async (key) => {
  if (appleLoading.value[key]) return
  appleLoading.value[key] = true
  const startedAt = Date.now()
  try {
    const response = await appleRequests[key]()
    const payload = response?.data || {}
    const ok = payload.code === 200
    appleResults.value[key] = {
      ok,
      msg: payload.msg || (ok ? '请求成功' : '请求失败'),
      data: payload.data || null,
      at: startedAt
    }
    if (key === 'login') {
      if (ok) {
        // 登录请求发起成功后，弹出输入框让用户填写手机收到的验证码
        appleCodeValue.value = ''
        appleCodeModalShow.value = true
        window.$message.info(payload.msg || '登录已发起，请输入手机收到的验证码')
      } else {
        window.$message.error(payload.msg || '登录失败')
      }
    } else if (!ok) {
      window.$message.error(payload.msg || '请求失败')
    }
  } catch (e) {
    appleResults.value[key] = {
      ok: false,
      msg: e?.message || '请求失败，请检查网络或后端服务',
      data: null,
      at: startedAt
    }
    window.$message.error('请求失败：' + (e?.message || '请检查网络或后端服务'))
  } finally {
    appleLoading.value[key] = false
  }
}

const closeAppleCodeModal = () => {
  appleCodeModalShow.value = false
  appleCodeValue.value = ''
}

// 提交验证码：调用 /apple/verifyCode，成功与失败都用后端返回的 msg 提示
const submitAppleCode = async () => {
  const code = (appleCodeValue.value || '').trim()
  if (!code) {
    window.$message.warning('请输入验证码')
    return
  }
  if (appleCodeLoading.value) return
  appleCodeLoading.value = true
  try {
    const response = await appleVerifyCode(code)
    const payload = response?.data || {}
    const ok = payload.code === 200
    const msg = payload.msg || (ok ? '验证码正确，登录成功' : '验证码错误，登录失败')
    // 把最终结果同步到「点击登录」卡片，方便回看
    if (appleResults.value.login) {
      appleResults.value.login.ok = ok
      appleResults.value.login.msg = msg
      appleResults.value.login.at = Date.now()
    }
    if (ok) {
      window.$message.success(msg)
      closeAppleCodeModal()
    } else {
      window.$message.error(msg)
    }
  } catch (e) {
    window.$message.error('验证码提交失败：' + (e?.message || '请检查网络或后端服务'))
  } finally {
    appleCodeLoading.value = false
  }
}

// PWA安装相关
const deferredPrompt = ref(null);
const showInstallPrompt = ref(false);

// 检查是否支持PWA安装
const checkPWAInstallSupport = () => {
  // 检查浏览器是否支持PWA
  if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
    // 监听 beforeinstallprompt 事件
    const beforeInstallPromptHandler = (e) => {
      // 阻止默认的安装提示
      e.preventDefault();
      // 保存事件以便稍后使用
      deferredPrompt.value = e;
      // 显示安装按钮
      showInstallPrompt.value = true;
    };
    
    window.addEventListener('beforeinstallprompt', beforeInstallPromptHandler);
    
    // 返回清理函数
    return () => {
      window.removeEventListener('beforeinstallprompt', beforeInstallPromptHandler);
    };
  }
  
  return () => {};
};

// 安装PWA
const installPWA = () => {
  if (deferredPrompt.value) {
    // 显示安装提示
    deferredPrompt.value.prompt();
    // 等待用户响应
    deferredPrompt.value.userChoice.then((choiceResult) => {
      if (choiceResult.outcome === 'accepted') {
        console.log('用户接受了PWA安装');
      } else {
        console.log('用户拒绝了PWA安装');
      }
      // 重置 deferredPrompt 变量
      deferredPrompt.value = null;
      // 隐藏安装提示
      showInstallPrompt.value = false;
    });
  }
};

// 检查是否支持PWA功能
const isPWASupported = () => {
  return typeof navigator !== 'undefined' && 'serviceWorker' in navigator;
};

// 页面加载时检查PWA安装支持
onMounted(() => {
  const cleanup = checkPWAInstallSupport();
  
  // 在组件卸载时清理事件监听器
  // 这里我们不需要显式调用cleanup，因为Vue会在组件卸载时自动清理
});

//设置分组
let configData = ref([]);
let systemConfig = ref([]);
let plugConfig = ref({});
// 插件二维码设置

let qrTitle = ref("注意区分手机QQ登录二维码和微信登录二维码");

let qqvipPlugopen=ref(false)
let kgPlugopen=ref(false)

//qq插件二维码信息
let qqqr = ref("");
//酷狗插件二维码信息
let kgqr = ref("");
// 酷狗签到的开始结束时间
let kgbeginendtime = ref("")

// 刷新页面设置数据
let refreshData= () => {

  configData.value=[]
  systemConfig.value = []
  plugConfig.value = {};
  getAllSet().then((value)=>{
    console.log("获取全部设置:"+value.data)
    if (value.data.code===200){
      stconfigInfoStore.setData(value.data.data)
      configData.value= stconfigInfoStore.data
      //根据configData 的 configKey分组
      configData.value.forEach(item => {
        let stringsKey = item.configKey.split(".");
        
        // 跳过 expand.aliyun 开头的配置项（不显示但保留数据）
        if (item.configKey.startsWith('expand.aliyun')) {
          return;
        }
        
        if (stringsKey[0]==="system") {
          systemConfig.value.push(item)
        }else if (stringsKey[0]==="plug"){

          let tempplugset = plugConfig.value[stringsKey[1]];
          if (tempplugset===undefined||tempplugset===null||tempplugset.length===0){
            plugConfig.value[stringsKey[1]] = [item]
          }else{
            tempplugset.push(item)
            plugConfig.value[stringsKey[1]]=tempplugset;
          }
          if (item.configKey==="plug.qqvip.open"){
            qqvipPlugopen.value = item.configValue === "true";
            console.log("plug.qqvip.open:"+item.configValue)
          }
          if (item.configKey==="plug.kg.open"){
            kgPlugopen.value = item.configValue === "true";
            console.log("plug.kg.open:"+item.configValue)
          }
          if (item.configKey==="plug.kg.sign.begin-end.time"){
            kgbeginendtime.value = item.configValue;
            console.log("plug.kg.sign.begin-end.time:"+item.configValue)
          }
        }
        else{
          systemConfig.value.push( item)
        }
      });
    }else{
      window.$message.error("错误信息："+"获取整体设置失败检查服务器是否异常！")
    }
  })
  getAllOption().then((value)=>{
    console.log("获取的设置是：",value.data)
    if (value.data.code===200){
      stconfigInfoStore.setOption(value.data.data)
    }else{
      window.$message.error("错误信息："+"获取参数信息失败检查服务器是否异常！")
    }
  })
}
//刷新数据
refreshData();

// 设置弹出框
let showModal = ref(false)
let tempModalTile = ref("")
let tempModalRemark = ref("")
let tempModalType = ref("")
let tempModalValue = ref("")
let tempModalKey = ref("")
let tempModalKeyNullCheck = ref(0)
let tempModalDisabled = ref(0)
let tempOptions = ref("")

//关闭弹窗
let  closeDialog = ()=>{
  showModal.value=false
  tempModalTile.value= ''
  tempModalRemark.value=''
  tempModalType.value=''
  tempModalValue.value=''
  tempModalKey.value=''
  tempModalKeyNullCheck.value=0
  tempModalDisabled.value=0
  tempOptions.value=''
}

//打开弹窗
let openModal =(item)=>{
  showModal.value=true
  // console.log("item:"+JSON.stringify(item))
  tempModalTile.value = item.configName;
  tempModalRemark.value = item.configRemark;
  tempModalType.value= item.configType;
  if(item.configType==="number"){
    tempModalValue =ref(Number(item.configValue));
  }else if(item.configType==="boolean"){
    tempModalValue =ref(JSON.parse(item.configValue));
  }else if(item.configType==="select"){
    tempModalValue =ref(item.configValue);
    // 解析 configOptions JSON 字符串为数组
    try {
      tempOptions.value = JSON.parse(item.configOptions);
    } catch (e) {
      console.error('解析 configOptions 失败:', e);
      tempOptions.value = [];
    }
  }
  else{
    tempModalValue =ref(item.configValue);
  }
  tempModalKeyNullCheck.value = item.configNullCheck;
  tempModalDisabled.value=item.configDisabled;
  tempModalKey.value=item.configKey;
}
//保存设置
let setConfig = ()=>{
if (tempModalKeyNullCheck.value===1){
  if (tempModalType==='boolean'){
    if (tempModalValue.value===null||tempModalValue.value===undefined){
      window.$message.error("请填写内容是或者否")
      return;
    }
  }
  if (tempModalType==='number'){
    if (tempModalValue.value>=0){
      window.$message.error("数值类型必须大于等于 0")
      return;
    }
  }
  if (tempModalType==='input'||tempModalType==='path'||tempModalType==='password'){
    if (tempModalValue.value===''||tempModalValue.value===null||tempModalValue.value===undefined){
      window.$message.error("请填写内容")
      return;
    }
  }
}
// 校验 select 类型的值是否在选项列表内
if (tempModalType==='select'){
  if (!tempOptions.value || tempOptions.value.length === 0) {
    window.$message.error("该配置项没有有效的选项列表，请检查数据")
    return;
  }
  // 提取所有选项的 value 值
  const validValues = tempOptions.value.map(opt => opt.value);
  if (!validValues.includes(tempModalValue.value)) {
    window.$message.error(`选择的值 "${tempModalValue.value}" 不在允许的选项中，请重新选择`)
    return;
  }
}
  updateConfig(tempModalKey.value,tempModalValue.value).then(value => {
    if(value.data.code===200){
      window.$message.success("修改成功!")
      getAllSet().then((value)=>{
        // console.log("获取全部设置:"+value.data)
        if (value.data.code===200){
          stconfigInfoStore.clearData()
          stconfigInfoStore.setData(value.data.data)
          // configData.value=value.data.data

          refreshData()
        }else{
          window.$message.error("错误信息："+"获取整体设置失败检查服务器是否异常！")
        }
      })
      closeDialog()
    }else{
      window.$message.error("修改失败："+value.data.msg)
    }
  })
}
// 退出
let clogout=() => {
  logout(stuserInfoStore.loginDevice).then(value => {
    if(value.data.code===200){
      window.$message.success("退出成功")
      stuserInfoStore.clearUserInfo()
      stconfigInfoStore.clearData()
      // 清空cookie
      console.log("Cookies.get('sqmusic'):"+Cookies.get('sqmusic'))
      console.log("Cookies.get('token'):"+Cookies.get('token'))
      Cookies.set('sqmusic', '');
      Cookies.set('token', '');
      window.location.href="/"
    }else{
      window.$message.error("退出失败："+value.data.msg)
    }
  })
}

let getqqvipWechatQr=()=>{
  getQQVipWechatQrCode().then((value)=>{
    qqqr.value = value.data.data
    qrTitle.value = "↓↓↓↓↓↓↓↓↓↓使用微信扫码（成功后等待5-10秒点击下方检测二维码状态）↓↓↓↓↓↓↓↓↓↓↓↓"
    refreshData()
  })
}

// 获取QQVIP登录二维码
let getqqvipqqQr=()=>{
  getQQVipQrCode().then((value)=>{
    qqqr.value = value.data.data
    qrTitle.value = "↓↓↓↓↓↓↓↓↓↓使用手机QQ扫码（成功后等待5-10秒点击下方检测二维码状态）↓↓↓↓↓↓↓↓↓↓↓↓"
    refreshData()
  })
}
/**
 * 获取二维码状态
 */
let getQQVipQrCodeStatusc=()=>{
  getQQVipQrCodeStatus().then((value)=>{
    console.log("获取的状态是：",value)
    if (value.data.code===200){
      window.$message.success("扫码成功（已获取到用户信息）")
      qqqr.value="";
      qrTitle.value="扫码成功了去搜索看看！";
    }else{
      window.$message.error(value.data.msg)
      qrTitle.value="扫码有点问题，重试一下或者检查下网络啥问题！";
    }
    refreshData()
  })
}
//刷新二维码
let refreshQQvipCookiec=()=>{
  refreshQQvipCookie().then(value => {
    if (value.data.code===200){
      window.$message.success("刷新成功")
    }else{
      window.$message.error(value.data.msg)
    }
    refreshData()

  })
}
// 获取酷狗登录二维码
let getKgQr=()=>{
  getKgQrCode().then((value)=>{
    kgqr.value=value.data.data
    refreshData()
  })
}
// 获得酷狗微信等枯二维码
let fgetKgWxQrCode = ()=>{
  getKgWxQrCode().then((value)=>{
    kgqr.value=value.data.data
    window.$message.error(value.data.msg)
  })
}
//获得酷狗微信二维码登录状态
let fgetKgWxQrCodeStatus = ()=>{
  getKgWxQrCodeStatus().then((value)=>{
    if (value.data.code===200&&value.data){
      kgqr.value="";
      window.$message.success("扫码成功")
    }else{
      window.$message.error("未获得扫码结果（长时间未获得请重新获取并扫码）")
    }
    refreshData()
  })
}
//获得酷狗二维码登录状态
let fgetKgQrCodeStatus = ()=>{
  getKgQrCodeStatus().then((value)=>{
    if (value.data.code===200&&value.data.data){
      kgqr.value="";
      window.$message.success("扫码成功")
    }else{
      window.$message.error("未获得扫码结果（长时间未获得请重新获取并扫码）")
    }
    refreshData()
  })
}

// 刷新酷狗登录状态
let fkgRefreshToken = ()=>{
  kgRefreshToken().then((value)=>{
    if (value.data.code===200){
      window.$message.success("刷新成功")
    }else{
      window.$message.error("刷新失败")
    }
    refreshData()
  })
}
// 酷狗手动签到
let fkgSign = ()=>{
  kgSign().then((value)=>{
    if (value.data.code===200){
      window.$message.success("签到成功")
    }else{
      window.$message.error("签到失败")
    }
    refreshData()
  })
}

let  handleFinish = ({
                       file,
                       event
                     })=>{
  // console.log("file:"+file.status)
  // console.log("event:"+JSON.stringify(event))
  // console.log("file:"+JSON.stringify(file))
  //
  if (file.status=='finished'){
    window.$message.success("配置导入成功!")
  }else{
    window.$message.error("配置导入失败!")
  }
}
</script>

<template>
  <n-card title="系统设置">
    <n-list v-for="(item, index) in systemConfig">
      <n-list-item v-if="item.configShow===1">
        <n-popover trigger="hover">
          <template #trigger>
            <n-thing :title="item.configName" :description="item.configValue" />
          </template>
          <span>{{item.configRemark}}</span>
        </n-popover>
        <template #suffix>
          <n-button @click="openModal(item)" > 修改</n-button>
        </template>
      </n-list-item>
    </n-list>
  </n-card>
  
  <n-card title="插件登录">
    <n-tabs type="line"  animated>
      <n-tab-pane display-directive="if" name="qqvip" tab="qqvip" v-if="qqvipPlugopen">
        <n-flex justify="space-around" >
          <p>{{qrTitle}}</p>
          <n-image :alt="qrTitle"  width="200" v-if="qqqr" :src="qqqr"></n-image>
        </n-flex>
        <n-divider>
        </n-divider>
        <n-flex vertical>
          <n-flex  inline justify="space-around" size="large">
            <n-button @click="getqqvipqqQr">
              ①获手机QQ二维码
            </n-button>
            <n-button @click="getqqvipWechatQr">
              ①微信二维码
            </n-button>
          </n-flex>
          <n-flex vertical justify="space-around" size="large">

          </n-flex>

        <n-button @click="getQQVipQrCodeStatusc">
          ② 检查二维码状态
        </n-button>
        <n-divider>
          辅助功能
        </n-divider>
        <n-button @click="refreshQQvipCookiec">
          刷新当前登录cookie
        </n-button>
        </n-flex>
      </n-tab-pane>
      
      <n-tab-pane display-directive="if" name="酷狗概念" tab="酷狗概念" v-if="kgPlugopen">
        <n-image v-if="kgqr" width="200" :src="kgqr"></n-image>
        <n-divider v-if="kgLastTime!==''">
          酷狗签到领取VIP信息：
          <br>
          {{kgbeginendtime}}
        </n-divider>
        <n-divider v-else>
          暂无签到信息请下方手动签到
        </n-divider>
        <n-flex vertical>
          <n-button @click="fgetKgWxQrCode">
            ①获取酷狗微信二维码
          </n-button>
          <n-button @click="fgetKgWxQrCodeStatus">
            ②获取酷狗微信二维码扫码状态(扫完后等一小会然后点)
          </n-button>
        </n-flex>
        <n-divider>
          辅助功能（请勿频繁手动签到）每次签到获得一天vip
        </n-divider>
        <n-flex vertical>
          <n-button @click="fkgRefreshToken">
            刷新登录信息
          </n-button>
          <n-button @click="fkgSign">
            酷狗手动签到
          </n-button>
        </n-flex>
      </n-tab-pane>
  <!-- Apple Music 登录与诊断 -->
      <n-tab-pane name="apple" tab="Apple Music" display-directive="if">
      <div class="apple-panel">
    <div class="apple-head">
      <div>
        <div class="apple-title">登录与凭证</div>
        <div class="apple-subtitle">账号登录 · 凭证查看 · 服务诊断</div>
      </div>
      <div class="apple-badges" v-if="appleBadge">
        <n-tag size="small" round :type="appleBadge.loggedIn ? 'success' : 'warning'">
          {{ appleBadge.loggedIn ? '已登录' : '未登录' }}
        </n-tag>
        <n-tag v-if="appleBadge.serviceOk !== null" size="small" round
               :type="appleBadge.serviceOk ? 'success' : 'error'">
          服务{{ appleBadge.serviceOk ? '正常' : '异常' }}
        </n-tag>
        <n-tag v-if="appleBadge.needsCode" size="small" round type="warning">等待验证码</n-tag>
      </div>
    </div>

    <p class="apple-desc">
      登录使用服务端已保存的 Apple 账号；若尚未保存，请先在「插件设置 → apple」中填写账号密码。
    </p>

    <div class="apple-actions">
      <div v-for="(action, index) in appleActions" :key="action.key" class="apple-action">
        <n-button block :type="action.key === 'login' ? 'primary' : 'default'"
                  :loading="appleLoading[action.key]" @click="runAppleAction(action.key)">
          <span class="apple-action-index">{{ String(index + 1).padStart(2, '0') }}</span>
          {{ action.title }}
        </n-button>
        <span class="apple-action-caption">{{ action.caption }}</span>
      </div>
    </div>

    <TransitionGroup name="apple-result" tag="div" class="apple-results">
      <div v-for="item in appleVisibleResults" :key="item.key" class="apple-result">
        <div class="apple-result-head">
          <strong>{{ item.title }}结果</strong>
          <n-tag size="small" round :type="item.result.ok ? 'success' : 'error'">
            {{ item.result.ok ? '成功' : '失败' }}
          </n-tag>
          <span class="apple-result-time">{{ appleFormatTime(item.result.at) }}</span>
          <n-button size="tiny" quaternary
                    @click="appleCopy(JSON.stringify(item.result, null, 2), item.title + '结果')">
            复制 JSON
          </n-button>
        </div>
        <div class="apple-result-msg" :class="{ 'apple-result-msg-error': !item.result.ok }">
          {{ item.result.msg }}
        </div>

        <div v-if="item.result.data" class="apple-result-body">
          <!-- Token：默认脱敏，按需展开与复制 -->
          <template v-if="item.key === 'token'">
            <div class="apple-chips">
              <span class="apple-chip">已登录：{{ item.result.data.loggedIn ? '是' : '否' }}</span>
              <span class="apple-chip">临时 Token：{{ item.result.data.dev?.length || 0 }}</span>
              <span class="apple-chip">长期 Token：{{ item.result.data.music?.length || 0 }}</span>
            </div>

            <div v-if="item.result.data.devToken" class="apple-token-group">
              <div class="apple-token-label">当前使用 · Dev Token（Authorization: Bearer）</div>
              <div class="apple-secret-row">
                <code class="apple-code">{{ appleRevealed.devToken ? item.result.data.devToken : appleMask(item.result.data.devToken) }}</code>
                <n-button size="tiny" quaternary @click="appleToggleReveal('devToken')">
                  {{ appleRevealed.devToken ? '隐藏' : '显示' }}
                </n-button>
                <n-button size="tiny" quaternary @click="appleCopy(item.result.data.devToken, 'Dev Token')">复制</n-button>
              </div>
            </div>

            <div v-if="item.result.data.mediaUserToken" class="apple-token-group">
              <div class="apple-token-label">当前使用 · Media User Token</div>
              <div class="apple-secret-row">
                <code class="apple-code">{{ appleRevealed.mediaUserToken ? item.result.data.mediaUserToken : appleMask(item.result.data.mediaUserToken) }}</code>
                <n-button size="tiny" quaternary @click="appleToggleReveal('mediaUserToken')">
                  {{ appleRevealed.mediaUserToken ? '隐藏' : '显示' }}
                </n-button>
                <n-button size="tiny" quaternary @click="appleCopy(item.result.data.mediaUserToken, 'Media User Token')">复制</n-button>
              </div>
            </div>

            <div v-if="item.result.data.dev?.length" class="apple-token-group">
              <div class="apple-token-label">临时 Token 缓存</div>
              <div v-for="(token, idx) in item.result.data.dev" :key="'dev-' + idx" class="apple-token-item">
                <div class="apple-token-meta">
                  <span>{{ token.type || '临时token' }}</span>
                  <span v-if="token.iss">签发方 {{ token.iss }}</span>
                  <span v-if="token.expireAt">到期 {{ token.expireAt }}</span>
                  <span v-if="token.remainSeconds !== null && token.remainSeconds !== undefined">
                    剩余 {{ appleFormatRemain(token.remainSeconds) }}
                  </span>
                  <n-tag v-if="token.expired === true" size="small" type="warning">已过期</n-tag>
                </div>
                <div class="apple-secret-row">
                  <code class="apple-code">{{ appleRevealed['dev-' + idx] ? token.token : appleMask(token.token) }}</code>
                  <n-button size="tiny" quaternary @click="appleToggleReveal('dev-' + idx)">
                    {{ appleRevealed['dev-' + idx] ? '隐藏' : '显示' }}
                  </n-button>
                  <n-button size="tiny" quaternary @click="appleCopy(token.token, '临时 Token')">复制</n-button>
                </div>
              </div>
            </div>

            <div v-if="item.result.data.music?.length" class="apple-token-group">
              <div class="apple-token-label">长期 Token 缓存</div>
              <div v-for="(token, idx) in item.result.data.music" :key="'music-' + idx" class="apple-token-item">
                <div class="apple-token-meta">
                  <span>{{ token.type || '长期token' }}</span>
                  <span v-if="token.expireAt">到期 {{ token.expireAt }}</span>
                </div>
                <div class="apple-secret-row">
                  <code class="apple-code">{{ appleRevealed['music-' + idx] ? token.token : appleMask(token.token) }}</code>
                  <n-button size="tiny" quaternary @click="appleToggleReveal('music-' + idx)">
                    {{ appleRevealed['music-' + idx] ? '隐藏' : '显示' }}
                  </n-button>
                  <n-button size="tiny" quaternary @click="appleCopy(token.token, '长期 Token')">复制</n-button>
                </div>
              </div>
            </div>

            <div class="apple-token-path">数据库路径：{{ item.result.data.path || '—' }}</div>
          </template>

          <!-- 登录状态 / Wrapper 信息 -->
          <template v-else>
            <div class="apple-kv">
              <div v-for="row in appleInfoRows(item.result.data, item.key)" :key="row.label" class="apple-kv-row">
                <span class="apple-kv-label">{{ row.label }}</span>
                <span class="apple-kv-value">{{ row.value }}</span>
              </div>
            </div>
            <div v-if="item.result.data.error" class="apple-inline-error">错误：{{ item.result.data.error }}</div>
            <div v-if="item.result.data.log" class="apple-log">
              <button class="apple-link" type="button" @click="appleToggleLog(item.key)">
                {{ appleLogExpanded[item.key] ? '收起日志' : '查看登录日志' }}
              </button>
              <pre v-if="appleLogExpanded[item.key]">{{ item.result.data.log }}</pre>
            </div>
          </template>
        </div>
      </div>
    </TransitionGroup>
      </div>
    </n-tab-pane>
    </n-tabs>
  </n-card>
  

  <n-card title="插件设置" style="margin-bottom: 16px">
    <n-tabs type="line" animated>
      <n-tab-pane
          display-directive="if"
          default-value="kw"
          v-for="(configItems, pluginName) in plugConfig"
          :key="pluginName"
          :name="pluginName"
          :tab="pluginName"
      >
        <n-list>
          <div v-for="(config, index) in configItems" :key="config.configKey || index">
            <n-list-item  v-if="config.configShow===1">
              <n-popover trigger="hover" >
                <template #trigger>
                  <n-thing :title="config.configName" :description="config.configValue" />
                </template>
                <span>{{config.configRemark}}</span>
              </n-popover>
              <template #suffix>
                <n-button size="small" @click="openModal(config)">
                  修改
                </n-button>
              </template>
            </n-list-item>
          </div>
        </n-list>
      </n-tab-pane>
      <n-tab-pane name="no-plugins" tab="无插件" v-if="Object.keys(plugConfig).length === 0">
        <n-empty description="暂无插件配置" />
      </n-tab-pane>
    </n-tabs>
  </n-card>
  
  <n-card title="登录信息">
    <div style="display: flex;flex-direction: column;width: 100%" >
      <n-p>token：{{token}}</n-p>
      <n-p>username：{{username}}</n-p>
      <n-button @click="changetheme">切换主题</n-button>
      
      <!-- PWA安装按钮移到这里 -->
      <n-button 
        v-if="isPWASupported()" 
        @click="installPWA" 
        style="margin-top: 10px;"
        :disabled="!showInstallPrompt"
        :title="!showInstallPrompt ? '暂不支持安装或已安装' : '安装应用到桌面'"
      >
        {{ showInstallPrompt ? '安装应用' : '安装应用（不可用）' }}
      </n-button>

      <div style="width: 100%; display: flex; flex-direction: column;">
        <n-upload
            style="width: 100%;"
            :action=getUploadJsonFileUrl()
            accept=".json"
            @finish="handleFinish"
            :headers="{
          'sqmusic': token,
        }"
        >
          <n-button style="margin-top: 10px; width: 100%" >导入歌单数据</n-button>
        </n-upload>
      </div>

      <n-button @click="clogout" style="margin-top: 10px;">退出</n-button>
    </div>
  </n-card>

<!--  弹出框-->
  <n-modal
      v-model:show="showModal"
      :title="tempModalTile"
      :draggable="{ bounds: 'none' }"
      :style="{ width: '800px' }"
  >
    <n-card
        :title="tempModalTile"
        :bordered="false"
        size="huge"
        role="card"
        aria-modal="true"
    >
      <div style="white-space: pre-wrap;">描述：{{tempModalRemark}}</div>
      <template #footer>
        <div v-if="tempModalType==='input'" >
          <n-input v-model:value="tempModalValue" :disabled="tempModalDisabled===1" />
        </div>
        <div v-if="tempModalType==='path'" >
          <n-input v-model:value="tempModalValue" :disabled="tempModalDisabled===1" />
        </div>
        <div v-if="tempModalType==='password'" >
          <n-input
              type="password"
              show-password-on="mousedown"
              placeholder="密码"
              v-model:value="tempModalValue"
              :disabled="tempModalDisabled===1"
          />
        </div>
        <div v-if="tempModalType==='boolean'" >
          <n-switch v-model:value="tempModalValue" :disabled="tempModalDisabled===1"/>
        </div>
        <div v-if="tempModalType==='number'" >
          <n-input-number v-model:value="tempModalValue"  :disabled="tempModalDisabled===1"  />
        </div>
        <div v-if="tempModalType==='select'" >
          <n-select
            v-model:value="tempModalValue"
            :options="tempOptions"
            :disabled="tempModalDisabled===1"
            placeholder="请选择"
            :multiple="false"
          />
        </div>
        <div v-if="tempModalType===''||tempModalType===null" >
          <n-input v-model:value="tempModalValue" :disabled="tempModalDisabled===1" />
        </div>

        <br>
        <br>
        <div style="display: flex;flex-direction: row;justify-content: flex-end">
          <n-button @click="setConfig">确定</n-button>
          <div style="width: 30px;"></div>
          <n-button @click="closeDialog">取消</n-button>
        </div>
      </template>
    </n-card>
  </n-modal>

<!--  Apple 登录验证码弹窗 -->
  <n-modal
      v-model:show="appleCodeModalShow"
      preset="card"
      title="Apple 登录验证码"
      style="width: 420px"
      :bordered="false"
      :mask-closable="false"
  >
    <p class="apple-code-tip">登录已发起，请输入发送到你手机上的 Apple 验证码，验证通过后才会真正登录。</p>
    <n-input
        v-model:value="appleCodeValue"
        placeholder="请输入验证码"
        clearable
        :input-props="{ autocomplete: 'one-time-code' }"
        @keyup.enter="submitAppleCode"
    />
    <template #footer>
      <div class="apple-code-footer">
        <n-button :disabled="appleCodeLoading" @click="closeAppleCodeModal">取消</n-button>
        <n-button type="primary" :loading="appleCodeLoading" @click="submitAppleCode">提交并登录</n-button>
      </div>
    </template>
  </n-modal>
</template>

<style scoped>
.apple-panel {
  --apple-ease-out: cubic-bezier(0.23, 1, 0.32, 1);
}
.apple-code-tip {
  margin: 0 0 12px;
  line-height: 1.6;
}
.apple-code-footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
}
.apple-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}
.apple-title {
  font-size: 15px;
  font-weight: 600;
  letter-spacing: 0.01em;
}
.apple-subtitle {
  margin-top: 2px;
  font-size: 12px;
  opacity: 0.58;
}
.apple-badges {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 6px;
}
.apple-desc {
  margin: 10px 0 14px;
  font-size: 12px;
  line-height: 1.6;
  opacity: 0.62;
}
.apple-actions {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}
.apple-action {
  display: flex;
  flex-direction: column;
  gap: 5px;
  min-width: 0;
}
.apple-action :deep(.n-button) {
  height: 42px;
  transition: transform 140ms var(--apple-ease-out);
}
.apple-action:active :deep(.n-button) {
  transform: scale(0.97);
}
.apple-action-index {
  margin-right: 6px;
  font-size: 11px;
  font-variant-numeric: tabular-nums;
  opacity: 0.5;
}
.apple-action-caption {
  padding-left: 2px;
  font-size: 11px;
  opacity: 0.55;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.apple-results {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-top: 14px;
}
.apple-result {
  padding: 12px;
  border: 1px solid rgba(127, 127, 127, 0.18);
  border-radius: 12px;
  background: rgba(127, 127, 127, 0.06);
  overflow: hidden;
}
.apple-result-head {
  display: flex;
  align-items: center;
  gap: 8px;
}
.apple-result-head strong {
  font-size: 13px;
  font-weight: 600;
}
.apple-result-time {
  margin-left: auto;
  font-size: 11px;
  font-variant-numeric: tabular-nums;
  opacity: 0.5;
}
.apple-result-head :deep(.n-button) {
  margin-left: 2px;
}
.apple-result-msg {
  margin-top: 8px;
  font-size: 12px;
  line-height: 1.5;
}
.apple-result-msg-error,
.apple-inline-error {
  color: var(--n-error-color, #e88080);
}
.apple-result-body {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-top: 10px;
}
.apple-chips,
.apple-badges {
  gap: 6px;
}
.apple-chip {
  padding: 3px 8px;
  border-radius: 999px;
  background: rgba(127, 127, 127, 0.1);
  font-size: 11px;
  opacity: 0.85;
}
.apple-token-group {
  padding-top: 10px;
  border-top: 1px solid rgba(127, 127, 127, 0.14);
}
.apple-token-label {
  margin-bottom: 6px;
  font-size: 12px;
  font-weight: 600;
}
.apple-token-item + .apple-token-item {
  margin-top: 10px;
}
.apple-token-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 6px 12px;
  margin-bottom: 6px;
  font-size: 11px;
  opacity: 0.66;
}
.apple-secret-row {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  min-width: 0;
}
.apple-secret-row :deep(.n-button) {
  flex: 0 0 auto;
}
.apple-code {
  flex: 1;
  min-width: 0;
  padding: 6px 8px;
  border-radius: 8px;
  background: rgba(127, 127, 127, 0.08);
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 11px;
  line-height: 1.5;
  word-break: break-all;
  user-select: text;
}
.apple-token-path {
  font-size: 11px;
  opacity: 0.55;
  word-break: break-all;
}
.apple-kv {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 6px 12px;
}
.apple-kv-row {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}
.apple-kv-label {
  font-size: 11px;
  opacity: 0.55;
}
.apple-kv-value {
  font-size: 12px;
  word-break: break-all;
}
.apple-log {
  padding-top: 8px;
  border-top: 1px solid rgba(127, 127, 127, 0.14);
}
.apple-link {
  padding: 0;
  border: 0;
  background: none;
  color: var(--n-primary-color, #5b8cff);
  font-size: 12px;
  cursor: pointer;
  transition: opacity 140ms var(--apple-ease-out);
}
@media (hover: hover) and (pointer: fine) {
  .apple-link:hover {
    opacity: 0.7;
  }
}
.apple-log pre {
  max-height: 170px;
  margin: 8px 0 0;
  padding: 8px;
  border-radius: 8px;
  background: rgba(127, 127, 127, 0.08);
  font-size: 11px;
  line-height: 1.5;
  white-space: pre-wrap;
  word-break: break-all;
  overflow: auto;
}
.apple-result-enter-active,
.apple-result-leave-active {
  transition: opacity 180ms var(--apple-ease-out), transform 180ms var(--apple-ease-out);
}
.apple-result-enter-from {
  opacity: 0;
  transform: translateY(6px) scale(0.985);
}
.apple-result-leave-to {
  opacity: 0;
  transform: translateY(-4px) scale(0.985);
}
.apple-result-move {
  transition: transform 180ms var(--apple-ease-out);
}
@media (prefers-reduced-motion: reduce) {
  .apple-action :deep(.n-button),
  .apple-link,
  .apple-result-enter-active,
  .apple-result-leave-active,
  .apple-result-move {
    transition-duration: 120ms;
  }
  .apple-action:active :deep(.n-button) {
    transform: none;
  }
  .apple-result-enter-from,
  .apple-result-leave-to {
    transform: none;
  }
}
</style>