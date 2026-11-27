import api from './api'; // <-- đổi đúng tên file axios instance của bạn (file có interceptor refresh token)
import { API_URL } from '../config/env';

/* ------------------------------------------------------------------
   Khớp với BrandController / BrandResponse của BE:
   BrandResponse { brandId, brandName, description, logo, brandStatus, createdAt, updatedAt }
   normalize() đổi về dạng trang dùng:
   { id, name, description, logo, status: 'ACTIVE'|'INACTIVE', productCount, createdAt }
------------------------------------------------------------------- */
const unwrap = (res) => res.data?.data ?? res.data;

const pick = (o, ...keys) => {
    for (const k of keys) if (o?.[k] != null && o[k] !== '') return o[k];
    return undefined;
};

// Logo BE trả về thường là đường dẫn tương đối -> ghép với địa chỉ server để hiển thị được
let FILE_ORIGIN = '';
try { FILE_ORIGIN = new URL(API_URL, window.location.origin).origin; } catch { /* bỏ qua */ }

export function resolveLogo(v) {
    if (!v) return '';
    const s = String(v).replace(/\\/g, '/');
    if (/^(https?:|data:|blob:)/i.test(s)) return s;
    return `${FILE_ORIGIN}/${s.replace(/^\/+/, '')}`;
}

function normalize(raw) {
    const st = pick(raw, 'brandStatus', 'status', 'active', 'isActive');
    return {
        ...raw,
        id: pick(raw, 'brandId', 'id'),
        name: pick(raw, 'brandName', 'name') ?? '',
        description: pick(raw, 'description') ?? '',
        logo: resolveLogo(pick(raw, 'logo', 'logoUrl')),
        status: /^pending$/i.test(String(st))
            ? 'PENDING'
            : st === undefined || st === true || /^(active|enabled|true)$/i.test(String(st)) ? 'ACTIVE' : 'INACTIVE',
        productCount: pick(raw, 'productCount') ?? 0,
        createdAt: pick(raw, 'createdAt'),
    };
}

export async function listBrands() {
    const d = unwrap(await api.get('/brands', { params: { size: 1000 } }));
    const arr = Array.isArray(d) ? d : d?.content ?? d?.items ?? [];
    const brands = arr.map(normalize);

    // BrandResponse chưa có số sản phẩm -> đếm bằng GET /brands/{id}/products (BE trả danh sách sản phẩm của hãng).
    // Cách tốt hơn: thêm productCount vào BrandResponse ở BE rồi bỏ đoạn này.
    return Promise.all(
        brands.map(async (b) => {
            if (b.productCount) return b;
            try {
                const list = unwrap(await api.get(`/brands/${b.id}/products`));
                const n = Array.isArray(list) ? list.length : list?.content?.length ?? list?.totalElements ?? 0;
                return { ...b, productCount: n };
            } catch (e) {
                console.warn('[brands] không đếm được sản phẩm của', b.name, e?.response?.status ?? e?.message);
                return b;
            }
        })
    );
}

// BE chưa có GET /brands/{id} -> lấy danh sách rồi tìm theo id (không đếm sản phẩm).
export async function getBrandById(id) {
    const d = unwrap(await api.get('/brands', { params: { size: 100 } }));
    const arr = Array.isArray(d) ? d : d?.content ?? d?.items ?? [];
    const raw = arr.find((x) => String(pick(x, 'brandId', 'id')) === String(id));
    return raw ? normalize(raw) : null;
}

// BE: @RequestPart("brand") = chuỗi JSON của BrandRequest { brandName, description } + @RequestPart("logo") = file.
// (BrandRequest không có status: đổi trạng thái dùng activate/deactivate bên dưới.)
const toFormData = ({ name, description, file, removeLogo }) => {
    const fd = new FormData();
    fd.append(
        'brand',
        new Blob(
            [JSON.stringify({ brandName: name, description: description ?? '', ...(removeLogo ? { removeLogo: true } : {}) })],
            { type: 'application/json' }
        )
    );
    if (file) fd.append('logo', file);
    return fd;
};
const multipart = { headers: { 'Content-Type': 'multipart/form-data' } };

export const createBrand = async (body) => unwrap(await api.post('/brands', toFormData(body), multipart));
export const updateBrand = async (id, body) => unwrap(await api.put(`/brands/${id}`, toFormData(body), multipart));
// BE: PATCH /brands/{id}/activate  và  PATCH /brands/{id}/deactivate
export const setBrandStatus = async (id, status) =>
    unwrap(await api.patch(`/brands/${id}/${status === 'ACTIVE' ? 'activate' : 'deactivate'}`));
export const deleteBrand = async (id) => api.delete(`/brands/${id}`);