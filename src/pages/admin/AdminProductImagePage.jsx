import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
    AlertCircle, Check, ChevronLeft, ChevronRight, Eye, Image as ImageIcon, Loader2, Plus, Star, Trash2, Upload, X,
} from 'lucide-react';
import { getAdminProduct, deleteProductImage, setPrimaryProductImage, uploadProductImages } from '../../service/productAdminService';

const IMG_TYPES = ['image/png', 'image/jpeg', 'image/webp'];
const IMG_MAX = 5 * 1024 * 1024; // 5MB
const MAX_IMAGES = 10;

const errMsg = (e) => {
    const d = e?.response?.data;
    return d?.message || e?.message || 'Có lỗi xảy ra, vui lòng thử lại.';
};

/* ---------- Component Modal Xác Nhận Xóa Ảnh ---------- */
function DeleteImageModal({ image, count, onConfirm, onClose }) {
    const [busy, setBusy] = useState(false);
    const isSingle = Boolean(image);

    useEffect(() => {
        const onKey = (e) => {
            if (e.key === 'Escape' && !busy) onClose();
        };
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, [busy, onClose]);

    const handleRunDelete = async () => {
        setBusy(true);
        try {
            await onConfirm();
        } finally {
            setBusy(false);
        }
    };

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/40 p-4 backdrop-blur-[2px]"
            onMouseDown={(e) => e.target === e.currentTarget && !busy && onClose()}
        >
            <div
                role="alertdialog"
                aria-modal="true"
                aria-labelledby="delete-modal-title"
                aria-describedby="delete-modal-desc"
                className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl"
            >
                <div className="flex items-start gap-4">
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-red-50 text-red-600">
                        <Trash2 size={24} strokeWidth={1.75} />
                    </span>
                    <div className="min-w-0 flex-1">
                        <h2 id="delete-modal-title" className="text-xl font-bold text-gray-900">
                            {isSingle ? 'Xóa ảnh này?' : `Xóa ${count} ảnh đã chọn?`}
                        </h2>
                        <p id="delete-modal-desc" className="mt-1 text-base text-gray-600">
                            Ảnh sẽ bị xóa khỏi sản phẩm và không thể khôi phục.
                        </p>
                    </div>
                    <button
                        type="button"
                        aria-label="Đóng"
                        onClick={onClose}
                        disabled={busy}
                        className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-700 disabled:opacity-50 transition-colors"
                    >
                        <X size={20} />
                    </button>
                </div>

                {isSingle && (
                    <div className="mt-6 flex flex-col items-center justify-center rounded-2xl border border-gray-200 bg-gray-50/60 p-4">
                        <div className="h-40 w-40 overflow-hidden rounded-xl bg-white p-2 border border-gray-100 shadow-sm flex items-center justify-center">
                            <img src={image.url} alt="Thumbnail to delete" className="h-full w-full object-contain" />
                        </div>
                        <p className="mt-3 text-sm font-medium text-gray-700 text-center truncate max-w-full">
                            {image.name || `Ảnh #${image.index || ''} · ${image.url.split('/').pop().split('?')[0]}`}
                        </p>
                    </div>
                )}

                <div className="mt-6 flex items-center justify-end gap-3">
                    <button
                        type="button"
                        autoFocus
                        onClick={onClose}
                        disabled={busy}
                        className="h-11 rounded-xl border border-gray-300 bg-white px-5 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50 hover:text-gray-900 disabled:opacity-50 transition-colors"
                    >
                        Hủy
                    </button>
                    <button
                        type="button"
                        onClick={handleRunDelete}
                        disabled={busy}
                        className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-red-600 px-6 text-sm font-medium text-white shadow-sm hover:bg-red-700 active:bg-red-800 disabled:opacity-50 transition-colors"
                    >
                        {busy && <Loader2 size={16} className="animate-spin" />}
                        <Trash2 size={16} strokeWidth={1.75} />
                        {isSingle ? 'Xóa ảnh' : `Xóa ${count} ảnh`}
                    </button>
                </div>
            </div>
        </div>
    );
}

/* ---------- Trang chính Quản lý Hình Ảnh Sản Phẩm ---------- */
export default function AdminProductImagesPage() {
    const { id: productId } = useParams();
    const navigate = useNavigate();

    const [product, setProduct] = useState(null);
    const [images, setImages] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [loadError, setLoadError] = useState('');
    const [actionError, setActionError] = useState('');
    const [successNotice, setSuccessNotice] = useState('');

    // Theo dõi thay đổi chờ lưu
    const [pendingFiles, setPendingFiles] = useState([]);
    const [removedIds, setRemovedIds] = useState(new Set());

    // Quản lý ID ảnh đại diện hiện tại (ưu tiên theo dõi ID/Key cụ thể)
    const [currentPrimaryId, setCurrentPrimaryId] = useState(null);
    const [currentPrimaryFileKey, setCurrentPrimaryFileKey] = useState(null);

    // Modal xóa & Preview state
    const [deleteTarget, setDeleteTarget] = useState(null);
    const [previewUrl, setPreviewUrl] = useState(null);
    const fileRef = useRef(null);

    const fetchProductData = async () => {
        try {
            setLoading(true);
            const data = await getAdminProduct(productId);
            setProduct(data);
            const formatted = (data.images || []).map((img) => ({
                id: img.id || img.imageId,
                url: img.url || img.imageUrl,
                isPrimary: Boolean(img.primary || img.isPrimary),
            }));
            setImages(formatted);
            setPendingFiles([]);
            setRemovedIds(new Set());

            // Tìm và ghim ảnh đại diện sẵn có từ server
            const serverPrimary = formatted.find((img) => img.isPrimary) || formatted[0];
            if (serverPrimary) {
                setCurrentPrimaryId(serverPrimary.id);
                setCurrentPrimaryFileKey(null);
            } else {
                setCurrentPrimaryId(null);
                setCurrentPrimaryFileKey(null);
            }
        } catch (e) {
            setLoadError(errMsg(e));
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (productId) {
            fetchProductData();
        }
    }, [productId]);

    const handleFilesSelect = (filesList) => {
        const files = Array.from(filesList || []);
        if (files.length === 0) return;

        const currentTotalCount = images.length + pendingFiles.length;
        if (currentTotalCount + files.length > MAX_IMAGES) {
            setActionError(`Mỗi sản phẩm tối đa ${MAX_IMAGES} ảnh.`);
            return;
        }

        for (const file of files) {
            if (!IMG_TYPES.includes(file.type)) {
                setActionError('Chỉ nhận định dạng ảnh PNG, JPG hoặc WEBP.');
                return;
            }
            if (file.size > IMG_MAX) {
                setActionError('Mỗi ảnh có dung lượng tối đa 5MB.');
                return;
            }
        }

        setActionError('');
        const newPending = files.map((file) => ({
            key: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
            url: URL.createObjectURL(file),
            file,
        }));

        setPendingFiles((prev) => {
            const nextFiles = [...prev, ...newPending];
            // Nếu trước đó chưa có ảnh nào cả (danh sách hoàn toàn trống), tự động lấy ảnh mới đầu tiên làm đại diện
            if (images.length === 0 && prev.length === 0 && nextFiles.length > 0) {
                setCurrentPrimaryFileKey(nextFiles[0].key);
                setCurrentPrimaryId(null);
            }
            return nextFiles;
        });
    };

    const handleRemoveImage = (item) => {
        let remainingImages = [];
        let remainingPending = [];

        if (item.file) {
            URL.revokeObjectURL(item.url);
            remainingPending = pendingFiles.filter((f) => f.key !== item.key);
            setPendingFiles(remainingPending);
            if (currentPrimaryFileKey === item.key) {
                setCurrentPrimaryFileKey(null);
                setCurrentPrimaryId(null);
            }
        } else {
            remainingImages = images.filter((img) => img.id !== item.id);
            setImages(remainingImages);
            setRemovedIds((prev) => new Set(prev).add(item.id));
            if (currentPrimaryId === item.id) {
                setCurrentPrimaryId(null);
                setCurrentPrimaryFileKey(null);
            }
        }

        // Nếu xóa mất ảnh đại diện hiện tại nhưng vẫn còn ảnh khác, tự động gán ảnh đầu tiên còn lại làm đại diện mới
        const allRemaining = [
            ...remainingImages,
            ...remainingPending,
        ];
        if (allRemaining.length > 0 && !currentPrimaryId && !currentPrimaryFileKey) {
            if (allRemaining[0].file) {
                setCurrentPrimaryFileKey(allRemaining[0].key);
            } else {
                setCurrentPrimaryId(allRemaining[0].id);
            }
        }
    };

    // Đặt ảnh làm đại diện thủ công
    const handleMarkPrimary = (item) => {
        if (item.file) {
            setCurrentPrimaryFileKey(item.key);
            setCurrentPrimaryId(null);
        } else {
            setCurrentPrimaryId(item.id);
            setCurrentPrimaryFileKey(null);
        }
    };

    const handleSaveAllChanges = async () => {
        setSaving(true);
        setActionError('');
        setSuccessNotice('');
        try {
            for (const imgId of removedIds) {
                await deleteProductImage(productId, imgId);
            }

            if (pendingFiles.length > 0) {
                const filesToUpload = pendingFiles.map((f) => f.file);
                await uploadProductImages(productId, filesToUpload);
            }

            if (currentPrimaryId) {
                await setPrimaryProductImage(productId, currentPrimaryId);
            }

            setSuccessNotice('Đã lưu thay đổi hình ảnh thành công!');
            await fetchProductData();
            setTimeout(() => setSuccessNotice(''), 3000);
        } catch (e) {
            setActionError(errMsg(e));
        } finally {
            setSaving(false);
        }
    };

    const allDisplayImages = [
        ...images,
        ...pendingFiles.map((f) => ({ ...f, isPending: true })),
    ];

    // Đảm bảo luôn có ít nhất một ảnh được chọn làm primary mặc định (ảnh đầu tiên) nếu chưa có ai nhận
    useEffect(() => {
        if (allDisplayImages.length > 0 && !currentPrimaryId && !currentPrimaryFileKey) {
            if (allDisplayImages[0].file) {
                setCurrentPrimaryFileKey(allDisplayImages[0].key);
            } else {
                setCurrentPrimaryId(allDisplayImages[0].id);
            }
        }
    }, [allDisplayImages.length]);

    const hasUnsavedChanges = pendingFiles.length > 0 || removedIds.size > 0 || true; // Luôn cho phép lưu khi có tương tác ảnh

    if (loading) {
        return (
            <div className="flex h-96 items-center justify-center">
                <Loader2 size={32} className="animate-spin text-green-600" />
            </div>
        );
    }

    if (loadError || !product) {
        return (
            <div className="rounded-2xl border border-gray-200 bg-white py-16 text-center">
                <p className="text-gray-700">Không tìm thấy thông tin sản phẩm: {loadError}</p>
                <Link to="/admin/products" className="mt-4 inline-flex h-10 items-center rounded-lg bg-green-600 px-5 text-sm font-medium text-white hover:bg-green-700">
                    Quay lại danh sách sản phẩm
                </Link>
            </div>
        );
    }

    return (
        <div className="space-y-6 pb-24">
            {/* Breadcrumb điều hướng */}
            <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm text-gray-500">
                <Link to="/admin/products" className="hover:text-green-700">Sản phẩm</Link>
                <ChevronRight size={14} className="text-gray-400" />
                <span className="text-gray-900 font-medium">{product.name}</span>
                <ChevronRight size={14} className="text-gray-400" />
                <span className="text-gray-900 font-medium">Hình ảnh</span>
            </nav>

            {/* Header thông tin sản phẩm */}
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
                <div className="flex items-center gap-4">
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-gray-200 bg-gray-50 overflow-hidden">
                        {images[0] ? (
                            <img src={images[0].url} alt={product.name} className="h-full w-full object-cover" />
                        ) : (
                            <Upload size={24} className="text-gray-400" />
                        )}
                    </div>
                    <div>
                        <div className="flex items-center gap-3">
                            <h1 className="text-2xl font-bold text-gray-900">{product.name}</h1>
                            <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-semibold text-green-700">
                                {allDisplayImages.length} ảnh
                            </span>
                        </div>
                        <p className="mt-0.5 text-sm font-mono text-gray-500">{product.sku || product.code || `ID: ${productId.slice(0, 8)}`}</p>
                    </div>
                </div>

                <Link
                    to="/admin/products"
                    className="inline-flex h-11 items-center gap-2 rounded-xl border border-gray-300 bg-white px-5 text-sm font-medium text-gray-700 shadow-sm transition-colors hover:bg-gray-50 hover:text-gray-900"
                >
                    <ChevronLeft size={16} />
                    Quay lại danh sách
                </Link>
            </div>

            {/* Thông báo lỗi hoặc thành công */}
            {actionError && (
                <div role="alert" className="flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700 shadow-sm">
                    <AlertCircle size={20} className="shrink-0" />
                    <span>{actionError}</span>
                    <button type="button" onClick={() => setActionError('')} className="ml-auto text-red-500 hover:text-red-700">
                        <X size={16} />
                    </button>
                </div>
            )}

            {successNotice && (
                <div role="status" className="flex items-center gap-3 rounded-xl border border-green-200 bg-green-50 px-5 py-4 text-sm text-green-800 shadow-sm">
                    <Check size={20} className="shrink-0 text-green-600" />
                    <span>{successNotice}</span>
                </div>
            )}

            {/* Khung kéo thả tải ảnh */}
            <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm space-y-4">
                <div
                    role="button"
                    tabIndex={0}
                    onClick={() => fileRef.current?.click()}
                    onDragOver={(e) => { e.preventDefault(); }}
                    onDrop={(e) => { e.preventDefault(); handleFilesSelect(e.dataTransfer.files); }}
                    className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-gray-300 bg-gray-50/50 px-6 py-10 text-center transition-all hover:border-green-500 hover:bg-gray-50"
                >
                    <span className="flex h-12 w-12 items-center justify-center rounded-full bg-green-50 text-green-600 mb-3 shadow-inner">
                        <Upload size={22} />
                    </span>
                    <p className="text-base text-gray-900 font-medium">
                        Kéo thả ảnh vào đây hoặc <span className="text-green-600 underline">chọn tệp</span>
                    </p>
                    <p className="mt-1 text-xs text-gray-500">PNG, JPG, WEBP · tối đa 5MB mỗi ảnh · tối đa 10 ảnh</p>
                </div>
                <input ref={fileRef} type="file" multiple accept={IMG_TYPES.join(',')} className="hidden" onChange={(e) => { handleFilesSelect(e.target.files); e.target.value = ''; }} />
            </div>

            {/* Trạng thái trống hoặc Lưới danh sách ảnh */}
            {allDisplayImages.length === 0 ? (
                <div className="rounded-2xl border border-gray-200 bg-white p-12 text-center shadow-sm flex flex-col items-center justify-center">
                    <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gray-100 text-gray-400 mb-4">
                        <ImageIcon size={32} strokeWidth={1.5} />
                    </span>
                    <h3 className="text-lg font-semibold text-gray-900">Sản phẩm chưa có hình ảnh</h3>
                    <p className="mt-1 text-sm text-gray-500 max-w-sm">
                        Tải ảnh đầu tiên lên. Ảnh đầu tiên sẽ được dùng làm ảnh đại diện của sản phẩm.
                    </p>
                </div>
            ) : (
                <>
                    <div className="flex items-center justify-between px-2">
                        <p className="text-xs text-gray-500">Ảnh đầu tiên hoặc ảnh có nhãn "Ảnh đại diện" sẽ là hình đại diện chính của sản phẩm. Nhấn <strong>Lưu thay đổi</strong> ở thanh dưới cùng để xác nhận.</p>
                        {hasUnsavedChanges && (
                            <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-medium text-amber-800 animate-pulse">
                                Có thay đổi chưa được lưu
                            </span>
                        )}
                    </div>

                    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                        {allDisplayImages.map((img, index) => {
                            // Kiểm tra chuẩn xác xem ảnh này có phải là ảnh đại diện đang được chọn không
                            const isPrimary = img.file
                                ? img.key === currentPrimaryFileKey
                                : img.id === currentPrimaryId;

                            return (
                                <div
                                    key={img.id || img.key}
                                    className={`group relative aspect-square overflow-hidden rounded-2xl border bg-white shadow-sm transition-all flex flex-col ${
                                        isPrimary ? 'border-2 border-green-600 ring-2 ring-green-600/20' : 'border-gray-200 hover:border-gray-300'
                                    }`}
                                >
                                    <span className="absolute right-3 top-3 z-10 rounded-md bg-black/60 px-2 py-0.5 text-xs font-mono font-medium text-white backdrop-blur-sm">
                                        #{index + 1}
                                        {img.file && <span className="ml-1 text-amber-300">(Mới)</span>}
                                    </span>

                                    <div className="relative flex-1 w-full overflow-hidden flex items-center justify-center p-4 bg-gray-50/50 cursor-pointer" onClick={() => setPreviewUrl(img.url)}>
                                        <img src={img.url} alt={`Product image ${index + 1}`} className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-105" />
                                    </div>

                                    {/* Nhãn Ảnh đại diện hiển thị rõ ràng */}
                                    {isPrimary && (
                                        <div className="bg-green-600 py-1.5 text-center text-xs font-semibold text-white tracking-wide z-0">
                                            Ảnh đại diện
                                        </div>
                                    )}

                                    {/* Dải nút công cụ khi hover */}
                                    <div className={`absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 via-black/40 to-transparent p-3 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2 ${isPrimary ? 'pb-8' : ''}`}>
                                        {!isPrimary && (
                                            <button
                                                type="button"
                                                title="Đặt làm ảnh đại diện"
                                                onClick={() => handleMarkPrimary(img)}
                                                className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-gray-700 shadow hover:bg-green-50 hover:text-green-600 transition-colors"
                                            >
                                                <Star size={16} />
                                            </button>
                                        )}
                                        <button
                                            type="button"
                                            title="Xem lớn"
                                            onClick={() => setPreviewUrl(img.url)}
                                            className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-gray-700 shadow hover:bg-gray-50 hover:text-blue-600 transition-colors"
                                        >
                                            <Eye size={16} />
                                        </button>
                                        <button
                                            type="button"
                                            title="Xóa ảnh"
                                            onClick={() => setDeleteTarget({ type: 'single', image: { ...img, index: index + 1 } })}
                                            className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-gray-700 shadow hover:bg-red-50 hover:text-red-600 transition-colors"
                                        >
                                            <Trash2 size={16} />
                                        </button>
                                    </div>
                                </div>
                            );
                        })}

                        {allDisplayImages.length < MAX_IMAGES && (
                            <button
                                type="button"
                                onClick={() => fileRef.current?.click()}
                                className="flex aspect-square flex-col items-center justify-center rounded-2xl border-2 border-dashed border-gray-300 bg-white p-6 text-center text-gray-500 hover:border-green-600 hover:bg-green-50/20 hover:text-green-600 transition-all group shadow-sm"
                            >
                                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-gray-50 border border-gray-200 text-gray-400 group-hover:bg-green-100 group-hover:border-green-200 group-hover:text-green-600 transition-colors mb-2">
                                    <Plus size={22} />
                                </span>
                                <span className="text-sm font-medium">Thêm ảnh</span>
                            </button>
                        )}
                    </div>
                </>
            )}

            {/* Thanh hành động cố định ở đáy màn hình */}
            <div className="fixed bottom-0 left-0 right-0 z-20 border-t border-gray-200 bg-white px-8 py-4 shadow-lg flex items-center justify-between">
                <span className="text-sm text-gray-600">
                    <span className="font-medium text-amber-600">Quản lý ảnh sản phẩm</span>
                </span>
                <div className="flex items-center gap-3">
                    <button
                        type="button"
                        disabled={saving}
                        onClick={fetchProductData}
                        className="h-11 rounded-lg border border-gray-300 bg-white px-5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                    >
                        Hủy / Làm mới
                    </button>
                    <button
                        type="button"
                        disabled={saving}
                        onClick={handleSaveAllChanges}
                        className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-green-600 px-6 text-sm font-medium text-white shadow-sm hover:bg-green-700 disabled:opacity-50 transition-colors"
                    >
                        {saving && <Loader2 size={16} className="animate-spin" />}
                        Lưu thay đổi
                    </button>
                </div>
            </div>

            {/* Modal Xác Nhận Xóa Ảnh */}
            {deleteTarget && (
                <DeleteImageModal
                    image={deleteTarget.type === 'single' ? deleteTarget.image : null}
                    count={0}
                    onConfirm={async () => {
                        if (deleteTarget.type === 'single') {
                            handleRemoveImage(deleteTarget.image);
                        }
                        setDeleteTarget(null);
                    }}
                    onClose={() => setDeleteTarget(null)}
                />
            )}

            {/* Modal xem ảnh phóng to */}
            {previewUrl && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm" onClick={() => setPreviewUrl(null)}>
                    <div className="relative max-h-[90vh] max-w-[90vw] overflow-hidden rounded-2xl bg-white p-2 shadow-2xl" onClick={(e) => e.stopPropagation()}>
                        <button
                            type="button"
                            onClick={() => setPreviewUrl(null)}
                            className="absolute right-4 top-4 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-black/60 text-white hover:bg-black transition-colors"
                        >
                            <X size={18} />
                        </button>
                        <img src={previewUrl} alt="Preview" className="max-h-[82vh] max-w-[85vw] object-contain rounded-lg" />
                    </div>
                </div>
            )}
        </div>
    );
}