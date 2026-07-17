import { defineStore } from 'pinia';
import { ref } from 'vue';
import { getCurrentRole } from '@/api/resource-card';
import { getUserRole } from '@/api/quality-card';

export interface UserInfo {
  userId: string;
  userName: string;
  department: string;
  role: 'admin' | 'user';
}

export const useUserStore = defineStore('user', () => {
  const userInfo = ref<UserInfo | null>(null);
  const token = ref<string>('');
  const uid = ref<string>('');
  const uname = ref<string>('');
  const did = ref<string>('');

  // 资源卡角色: operator | manager | normal
  const rcRole = ref<string>(localStorage.getItem('rc_role') || '');
  // 品控卡角色数组
  const qcRoles = ref<string[]>(
    (() => { try { return JSON.parse(localStorage.getItem('qc_roles') || '[]'); } catch { return []; } })()
  );
  const qcOrgs = ref<any[]>(
    (() => { try { return JSON.parse(localStorage.getItem('qc_orgs') || '[]'); } catch { return []; } })()
  );

  // 从本地缓存载入已登录用户，保障刷新不丢失
  const localToken = localStorage.getItem('qy_token') || localStorage.getItem('rc_token') || '';
  const localUid = localStorage.getItem('qy_uid') || localStorage.getItem('rc_uid') || '';
  const localUname = localStorage.getItem('qy_uname') || localStorage.getItem('rc_uname') || '';
  const localDid = localStorage.getItem('qy_did') || '';
  if (localToken) {
    token.value = localToken;
    uid.value = localUid;
    uname.value = decodeURIComponent(localUname);
    did.value = localDid;
    if (localUid) {
      userInfo.value = {
        userId: localUid,
        userName: localUname || localUid,
        department: localDid,
        role: 'user',
      };
    }
  }

  async function fetchRcRole() {
    try {
      const res = await getCurrentRole();
      if (res.code === 0 && res.data?.role) {
        rcRole.value = res.data.role;
        localStorage.setItem('rc_role', res.data.role);
      }
    } catch (e) {
      console.error('获取资源卡角色失败', e);
    }
  }

  async function fetchQcRoles() {
    try {
      const res = await getUserRole();
      if (res.code === 0 && res.data?.roles) {
        qcRoles.value = res.data.roles;
        localStorage.setItem('qc_roles', JSON.stringify(res.data.roles));
      }
      if (res.data?.c_orgs) {
        qcOrgs.value = res.data.c_orgs;
        localStorage.setItem('qc_orgs', JSON.stringify(res.data.c_orgs));
      }
    } catch (e) {
      console.error('获取品控卡角色失败', e);
    }
  }

  /**
   * 从 URL 查询参数初始化登录态（OAuth 重定向回来时）
   */
  function initFromUrlParams() {
    let params = new URLSearchParams(window.location.search);
    // hash 模式下参数在 #/? 后面，search 是空的
    if (!params.get('token')) {
      const hash = window.location.hash.replace(/^#\/?\??/, '');
      params = new URLSearchParams(hash);
    }
    const t = params.get('token');
    const u = params.get('uid');
    const n = params.get('uname');
    const d = params.get('did');

    if (t) {
      setLoginState(
        {
          userId: u || '',
          userName: n ? decodeURIComponent(n) : u || '',
          department: d || '',
          role: 'user',
        },
        t,
        u || '',
        n || '',
        d || ''
      );
      // 清除 URL 中的认证参数
      params.delete('token');
      params.delete('uid');
      params.delete('uname');
      params.delete('did');
      const qs = params.toString();
      const hashIdx = window.location.href.indexOf('#/');
      const baseUrl = hashIdx >= 0 ? window.location.href.substring(0, hashIdx + 2) : window.location.pathname;
      const newUrl = qs ? `${baseUrl}?${qs}` : baseUrl;
      history.replaceState(null, '', newUrl);
      return true;
    }
    return false;
  }

  /**
   * 企微免密授权登录 — 跳转到后端 OAuth 处理
   */
  async function loginByQyCode(code: string, redirectPath = '') {
    window.location.href = `/api/Auth/LoginByCode?code=${code}&state=${encodeURIComponent(redirectPath)}`;
  }

  function setLoginState(user: UserInfo, tokenVal: string, uidVal = '', unameVal = '', didVal = '') {
    userInfo.value = user;
    token.value = tokenVal;
    uid.value = uidVal || user.userId;
    uname.value = unameVal || user.userName;
    did.value = didVal || user.department;
    localStorage.setItem('qy_token', tokenVal);
    localStorage.setItem('qy_uid', uidVal || user.userId);
    localStorage.setItem('qy_uname', unameVal || user.userName);
    localStorage.setItem('qy_did', didVal || user.department);
    localStorage.setItem('qy_user', JSON.stringify(user));
    // 兼容旧版 rc_* key
    localStorage.setItem('rc_token', tokenVal);
    // 清除上次会话的角色缓存，避免新用户继承旧角色
    localStorage.removeItem('rc_role');
    localStorage.removeItem('qc_roles');
    rcRole.value = '';
    qcRoles.value = [];
  }

  function logout() {
    userInfo.value = null;
    token.value = '';
    uid.value = '';
    uname.value = '';
    did.value = '';
    rcRole.value = '';
    qcRoles.value = [];
    ['qy_token', 'qy_uid', 'qy_uname', 'qy_did', 'qy_user', 'rc_token', 'rc_uid', 'rc_uname', 'rc_role', 'qc_roles'].forEach((k) => localStorage.removeItem(k));
  }

  return {
    userInfo,
    token,
    uid,
    uname,
    did,
    rcRole,
    qcRoles,
    qcOrgs,
    loginByQyCode,
    logout,
    setLoginState,
    initFromUrlParams,
    fetchRcRole,
    fetchQcRoles,
  };
});
