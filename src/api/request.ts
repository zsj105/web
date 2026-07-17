import axios from 'axios';

const request = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

request.interceptors.request.use(
  (config) => {
    const urlParams = new URLSearchParams(
      window.location.hash.split('?')[1] || window.location.search
    );
    const token = urlParams.get('token') || urlParams.get('qy_token') || localStorage.getItem('qy_token') || localStorage.getItem('rc_token');
    const uname = urlParams.get('uname') || null;
    const uid = urlParams.get('uid') || null;

    if (token && config.headers) {
      config.headers['Authorization'] = `Bearer ${token}`;
    }
    if (uname) {
      localStorage.setItem('qy_uname', decodeURIComponent(uname));
    }
    if (uid) {
      localStorage.setItem('qy_uid', uid);
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

request.interceptors.response.use(
  (response) => {
    return response.data;
  },
  (error) => {
    if (error.response) {
      if (error.response.status === 401) {
        ['qy_token', 'qy_uid', 'qy_uname', 'qy_did', 'qy_user', 'rc_token', 'rc_uid', 'rc_uname'].forEach((k) => localStorage.removeItem(k));
      }
      const msg = error.response.data?.cause || error.response.data?.message || '请求失败';
      return Promise.reject(new Error(msg));
    }
    return Promise.reject(error);
  }
);

export default request;
