/** NovaTech Spring Response<T>: { success, status, message, data, errors, timestamp }. */
export function unwrapResponse(response) {
  const body = response?.data;
  if (body && typeof body === 'object' && Object.prototype.hasOwnProperty.call(body, 'success')) {
    if (body.success === false) throw new Error(body.message || 'Yêu cầu không thành công');
    return body.data;
  }
  return body;
}
