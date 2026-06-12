/**
 * SWR fetcher — 通用的数据请求函数
 * 自动处理错误响应，让 SWR 能正确捕获异常
 */
export const fetcher = async (url: string) => {
  const res = await fetch(url);
  if (!res.ok) {
    const error = new Error('API Error');
    try {
      const body = await res.json();
      error.cause = body;
      error.message = body.message || `请求失败 (${res.status})`;
    } catch {
      error.message = `请求失败 (${res.status})`;
    }
    throw error;
  }
  return res.json();
};
