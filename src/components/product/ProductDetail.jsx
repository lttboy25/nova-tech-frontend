import React, { useEffect } from 'react'

export default function ProductDetail() {
      const { id } = useParams();
    useEffect(() => { if (id) track('VIEW_PRODUCT', { productId: id }); }, [id]);
  return (
    <div>
      Trang tạm
    </div>
  )
}
