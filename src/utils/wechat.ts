/**
 * 微信及企业微信 JS-SDK 封装工具
 */

declare const wx: any;

/**
 * 初始化企业微信 JS-SDK 配置
 * @param config 后端返回的签名参数
 */
export async function initWechatSDK(config: {
  appId: string;
  timestamp: number;
  nonceStr: string;
  signature: string;
}) {
  if (typeof wx === 'undefined') {
    console.warn('微信 JS-SDK 未加载');
    return false;
  }

  return new Promise((resolve) => {
    // 注入企业微信/微信 JS-SDK 权限配置
    wx.config({
      beta: true, // 必须这么写才能使用企微专属接口
      debug: false,
      appId: config.appId,
      timestamp: config.timestamp,
      nonceStr: config.nonceStr,
      signature: config.signature,
      jsApiList: ['scanQRCode', 'chooseImage', 'previewImage', 'uploadImage'],
    });

    wx.ready(() => {
      resolve(true);
    });

    wx.error((res: any) => {
      console.error('微信 SDK 初始化失败:', res);
      resolve(false);
    });
  });
}

/**
 * 唤起企业微信原生扫一扫
 */
export async function scanQRCode(): Promise<string> {
  return new Promise((resolve, reject) => {
    if (typeof wx === 'undefined') {
      return reject(new Error('微信 SDK 未加载'));
    }

    // 调用企业微信原生扫码接口
    wx.scanQRCode({
      desc: '请扫描资产条码或二维码',
      needResult: 1, // 1为直接返回扫描结果，0为扫码由微信处理
      scanType: ['qrCode', 'barCode'],
      success: (res: any) => {
        resolve(res.resultStr);
      },
      fail: (err: any) => {
        reject(err);
      },
    });
  });
}
