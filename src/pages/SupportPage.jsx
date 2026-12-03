import { useEffect } from 'react';
import { Link, NavLink, useParams } from 'react-router-dom';
import { ChevronRight, Mail, MapPin, Phone } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

/*
 * Các trang hỗ trợ khách hàng (nội dung chủ yếu là chữ), dùng chung 1 bố cục:
 *   /support/huong-dan-mua-hang, /support/chinh-sach-doi-tra, /support/chinh-sach-bao-hanh,
 *   /support/tra-cuu-don-hang, /support/chinh-sach-bao-mat
 * Nội dung bám theo nghiệp vụ thật của hệ thống (phí ship, điều kiện hủy đơn, thanh toán...).
 * Muốn sửa chữ: chỉ cần sửa mảng PAGES bên dưới.
 */

const CONTACT = {
  address: '12 Nguyễn Văn Bảo, P.4, Q. Gò Vấp, TP. Hồ Chí Minh',
  hotline: '1900 0000',
  email: 'hotro@novatech.vn',
  hours: '8:00 – 21:00, tất cả các ngày trong tuần',
};

const UPDATED = '01/12/2026';

// Mỗi section: { h: tiêu đề, p?: [đoạn văn], ul?: [gạch đầu dòng], ol?: [bước], table?: { head, rows } }
const PAGES = [
  {
    slug: 'huong-dan-mua-hang',
    title: 'Hướng dẫn mua hàng',
    intro:
      'Mua hàng tại NOVATECH chỉ mất vài bước. Trang này hướng dẫn từ lúc tìm sản phẩm đến khi nhận hàng, kèm cách tính phí vận chuyển và các hình thức thanh toán.',
    sections: [
      {
        h: '1. Tìm sản phẩm',
        p: ['Bạn có thể tìm sản phẩm theo một trong các cách sau:'],
        ul: [
          'Gõ tên sản phẩm vào ô tìm kiếm ở đầu trang (ví dụ: "laptop gaming", "chuột không dây").',
          'Mở menu "Danh mục" hoặc vào trang Sản phẩm, sau đó lọc theo danh mục, thương hiệu, khoảng giá, tình trạng còn hàng và sắp xếp theo giá.',
          'Dùng "Tư vấn AI": mô tả nhu cầu và ngân sách bằng lời bình thường, trợ lý sẽ gợi ý các sản phẩm đang còn hàng phù hợp. Chức năng này cần đăng nhập.',
        ],
      },
      {
        h: '2. Đăng ký và đăng nhập',
        p: [
          'Bạn cần có tài khoản để thêm sản phẩm vào giỏ và đặt hàng. Khi đăng ký, hãy dùng địa chỉ Gmail và số điện thoại chưa đăng ký trước đó. Hệ thống sẽ gửi mã OTP gồm 6 chữ số vào email; mã có hiệu lực trong 5 phút.',
          'Mật khẩu cần có chữ thường, chữ hoa, chữ số và ký tự đặc biệt. Nếu quên mật khẩu, bạn chọn "Quên mật khẩu" ở trang đăng nhập để đặt lại bằng mã OTP.',
        ],
      },
      {
        h: '3. Thêm vào giỏ hàng',
        ul: [
          'Ở trang chi tiết sản phẩm, chọn số lượng rồi bấm "Thêm vào giỏ hàng". Nút "Mua ngay" sẽ thêm sản phẩm và chuyển thẳng đến giỏ hàng.',
          'Số lượng trong giỏ không được vượt quá số hàng còn trong kho.',
          'Tại giỏ hàng, bạn có thể đổi số lượng, xóa sản phẩm và chọn những sản phẩm muốn thanh toán trong lần này. Sản phẩm không được chọn vẫn nằm lại trong giỏ.',
        ],
      },
      {
        h: '4. Đặt hàng',
        ol: [
          'Bấm "Tiến hành thanh toán" ở giỏ hàng.',
          'Nhập hoặc kiểm tra thông tin người nhận: họ tên, số điện thoại, địa chỉ giao hàng. Nếu tài khoản chưa có địa chỉ, địa chỉ bạn nhập ở lần đặt hàng đầu tiên sẽ được lưu vào hồ sơ cho những lần sau.',
          'Chọn hình thức giao hàng: Tiêu chuẩn hoặc Nhanh.',
          'Chọn phương thức thanh toán, kiểm tra lại đơn và bấm "Đặt hàng".',
        ],
      },
      {
        h: '5. Phí vận chuyển và thời gian giao',
        table: {
          head: ['Khoản phí', 'Mức phí'],
          rows: [
            ['Phí cơ bản (mọi đơn hàng)', '15.000đ'],
            ['Giao nhanh', 'Cộng thêm 20.000đ'],
            ['Địa chỉ ngoài Hà Nội, TP. Hồ Chí Minh, Đà Nẵng', 'Cộng thêm 10.000đ'],
          ],
        },
        p: [
          'Thời gian giao dự kiến: khoảng 5 ngày với giao Tiêu chuẩn và khoảng 2 ngày với giao Nhanh, tính từ ngày đặt hàng. Phí vận chuyển được hiển thị rõ ở trang thanh toán trước khi bạn bấm đặt hàng.',
        ],
      },
      {
        h: '6. Thanh toán',
        ul: [
          'Tiền mặt khi nhận hàng (COD): bạn thanh toán cho nhân viên giao hàng khi nhận hàng. Hóa đơn được tạo sau khi cửa hàng xác nhận đã thu tiền.',
          'Thẻ tín dụng: bạn nhập thông tin thẻ ở bước thanh toán. Khi giao dịch thành công, hóa đơn được tạo ngay và bạn có thể xem, in hoặc tải hóa đơn trong chi tiết đơn hàng.',
          'Nếu giao dịch thẻ không thành công, đơn hàng vẫn được giữ lại; bạn có thể thanh toán lại từ trang chi tiết đơn hàng.',
        ],
      },
      {
        h: '7. Hủy đơn hàng',
        p: [
          'Bạn có thể tự hủy đơn khi đơn đang ở trạng thái "Chờ xử lý" hoặc "Đã xác nhận" và chưa được thanh toán. Số lượng sản phẩm trong đơn sẽ được hoàn lại kho ngay.',
          'Đơn đã thanh toán bằng thẻ hoặc đã chuyển sang "Đang giao" thì không tự hủy được. Vui lòng liên hệ cửa hàng để được hỗ trợ.',
        ],
      },
    ],
  },
  {
    slug: 'chinh-sach-doi-tra',
    title: 'Chính sách đổi trả',
    intro:
      'NOVATECH hỗ trợ đổi trả để bạn yên tâm khi mua thiết bị công nghệ. Vui lòng đọc kỹ điều kiện bên dưới trước khi gửi yêu cầu.',
    sections: [
      {
        h: '1. Thời hạn đổi trả',
        ul: [
          'Đổi sản phẩm mới cùng loại trong 7 ngày kể từ ngày nhận hàng nếu sản phẩm có lỗi do nhà sản xuất.',
          'Trả hàng và hoàn tiền trong 7 ngày nếu cửa hàng giao sai sản phẩm, sai cấu hình hoặc sản phẩm bị hư hỏng khi vận chuyển.',
          'Sau 7 ngày, sản phẩm lỗi được xử lý theo Chính sách bảo hành.',
        ],
      },
      {
        h: '2. Điều kiện đổi trả',
        ul: [
          'Sản phẩm còn đầy đủ hộp, phụ kiện, quà tặng kèm (nếu có) và tem niêm phong của cửa hàng.',
          'Sản phẩm không bị rơi vỡ, vào nước, trầy xước nặng hoặc tự ý sửa chữa.',
          'Có mã đơn hàng hoặc hóa đơn mua hàng tại NOVATECH.',
          'Tài khoản đăng nhập (Windows, Apple ID...) trên thiết bị đã được đăng xuất.',
        ],
      },
      {
        h: '3. Trường hợp không áp dụng',
        ul: [
          'Đổi ý không muốn mua nữa sau khi đã nhận hàng và sản phẩm không có lỗi.',
          'Phần mềm, bản quyền, thẻ cào hoặc sản phẩm đã kích hoạt mã số.',
          'Lỗi do người dùng: rơi vỡ, chập điện, dùng sai hướng dẫn của nhà sản xuất.',
        ],
      },
      {
        h: '4. Cách gửi yêu cầu',
        ol: [
          'Gọi hotline hoặc gửi email cho cửa hàng, ghi rõ mã đơn hàng (dạng ORD-ddMMyyyy-xxxxx), tên sản phẩm và mô tả lỗi kèm hình ảnh nếu có.',
          'Nhân viên sẽ kiểm tra và phản hồi trong vòng 24 giờ làm việc.',
          'Bạn mang sản phẩm đến cửa hàng hoặc gửi qua đơn vị vận chuyển theo hướng dẫn. Cửa hàng chịu phí vận chuyển nếu lỗi thuộc về nhà sản xuất hoặc cửa hàng.',
        ],
      },
      {
        h: '5. Hoàn tiền',
        p: [
          'Khoản hoàn tiền bằng giá trị sản phẩm trên hóa đơn. Đơn thanh toán bằng thẻ được hoàn về thẻ đã dùng; đơn COD được hoàn bằng chuyển khoản. Thời gian nhận tiền khoảng 5–7 ngày làm việc tùy ngân hàng.',
          'Đơn hàng đã thanh toán bằng thẻ có thể tự hủy trên website khi đơn còn ở trạng thái "Chờ xử lý" hoặc "Đã xác nhận"; hệ thống tự hoàn toàn bộ số tiền về thẻ và gửi email xác nhận. Đơn đang giao hoặc đã giao không hủy được.',
        ],
      },
    ],
  },
  {
    slug: 'chinh-sach-bao-hanh',
    title: 'Chính sách bảo hành',
    intro:
      'Tất cả sản phẩm tại NOVATECH là hàng chính hãng và được bảo hành theo tiêu chuẩn của nhà sản xuất. NOVATECH là đầu mối tiếp nhận và hỗ trợ bạn trong suốt thời gian bảo hành.',
    sections: [
      {
        h: '1. Thời gian bảo hành tham khảo',
        table: {
          head: ['Nhóm sản phẩm', 'Thời gian bảo hành'],
          rows: [
            ['Laptop, máy tính để bàn', '12 – 24 tháng (tùy hãng)'],
            ['Màn hình', '24 – 36 tháng'],
            ['Linh kiện (CPU, RAM, SSD, VGA...)', '36 tháng'],
            ['Chuột, bàn phím, tai nghe, phụ kiện', '6 – 24 tháng'],
          ],
        },
        p: ['Thời gian chính xác của từng sản phẩm được ghi trên phiếu bảo hành của hãng hoặc tem bảo hành.'],
      },
      {
        h: '2. Điều kiện được bảo hành',
        ul: [
          'Sản phẩm còn trong thời hạn bảo hành, tem bảo hành và số serial còn nguyên vẹn.',
          'Lỗi kỹ thuật do nhà sản xuất trong quá trình sử dụng bình thường.',
          'Có hóa đơn mua hàng tại NOVATECH. Bạn có thể xem và in lại hóa đơn trong mục Đơn hàng của tôi.',
        ],
      },
      {
        h: '3. Không thuộc phạm vi bảo hành',
        ul: [
          'Hư hỏng do rơi vỡ, va đập, vào nước, côn trùng, cháy nổ hoặc nguồn điện không ổn định.',
          'Sản phẩm đã bị tháo mở, sửa chữa bởi nơi không được hãng ủy quyền.',
          'Hao mòn tự nhiên như trầy xước bề mặt, phai màu, pin chai theo thời gian sử dụng.',
          'Lỗi phần mềm, virus hoặc mất dữ liệu. Vui lòng sao lưu dữ liệu trước khi gửi bảo hành.',
        ],
      },
      {
        h: '4. Quy trình bảo hành',
        ol: [
          'Liên hệ hotline hoặc email, cung cấp mã đơn hàng và mô tả lỗi.',
          'Mang sản phẩm đến cửa hàng hoặc gửi qua đơn vị vận chuyển theo hướng dẫn của nhân viên.',
          'Cửa hàng kiểm tra và gửi sản phẩm đến trung tâm bảo hành của hãng nếu cần. Thời gian xử lý thường từ 7 đến 15 ngày làm việc.',
          'Nhận lại sản phẩm đã sửa hoặc được đổi mới theo quyết định của hãng.',
        ],
      },
    ],
  },
  {
    slug: 'tra-cuu-don-hang',
    title: 'Tra cứu đơn hàng',
    intro:
      'Mọi đơn hàng đều được lưu trong tài khoản của bạn. Bạn có thể theo dõi trạng thái đơn, vận đơn và xem hóa đơn bất cứ lúc nào.',
    sections: [
      {
        h: 'Cách tra cứu',
        ol: [
          'Đăng nhập bằng tài khoản đã dùng để đặt hàng.',
          'Mở menu tài khoản ở góc phải trên cùng và chọn "Đơn hàng của tôi".',
          'Lọc theo trạng thái hoặc tìm theo mã đơn, sau đó bấm "Xem chi tiết" để xem sản phẩm, địa chỉ giao, mã vận đơn, ngày giao dự kiến và thông tin thanh toán.',
        ],
      },
      {
        h: 'Ý nghĩa các trạng thái đơn hàng',
        table: {
          head: ['Trạng thái', 'Ý nghĩa'],
          rows: [
            ['Chờ xử lý', 'Đơn vừa được tạo, đang chờ cửa hàng kiểm tra. Bạn có thể tự hủy nếu chưa thanh toán.'],
            ['Đã xác nhận', 'Cửa hàng đã kiểm tra đơn và đang chuẩn bị hàng. Bạn vẫn có thể tự hủy nếu chưa thanh toán.'],
            ['Đang giao', 'Đơn đã được giao cho đơn vị vận chuyển. Không thể hủy đơn ở trạng thái này.'],
            ['Đã giao', 'Bạn đã nhận hàng. Đơn COD được ghi nhận đã thanh toán và có hóa đơn.'],
            ['Đã hủy', 'Đơn đã bị hủy, số lượng sản phẩm được hoàn lại kho.'],
          ],
        },
      },
      {
        h: 'Không tìm thấy đơn hàng?',
        p: [
          'Hãy kiểm tra bạn đã đăng nhập đúng tài khoản dùng để đặt hàng chưa. Nếu vẫn không thấy, vui lòng liên hệ cửa hàng và cung cấp email, số điện thoại đặt hàng để được hỗ trợ.',
        ],
      },
    ],
    cta: true,
  },
  {
    slug: 'chinh-sach-bao-mat',
    title: 'Chính sách bảo mật',
    intro:
      'NOVATECH tôn trọng và bảo vệ thông tin cá nhân của bạn. Chính sách này giải thích chúng tôi thu thập những thông tin gì, dùng vào việc gì và bảo vệ chúng như thế nào.',
    sections: [
      {
        h: '1. Thông tin chúng tôi thu thập',
        ul: [
          'Thông tin tài khoản: họ tên, email, số điện thoại, địa chỉ và ảnh đại diện (nếu bạn cập nhật).',
          'Thông tin đơn hàng: sản phẩm đã mua, thông tin người nhận, địa chỉ giao hàng, phương thức và trạng thái thanh toán.',
          'Dữ liệu sử dụng website: sản phẩm bạn đã xem, từ khóa tìm kiếm và sản phẩm thêm vào giỏ. Với khách chưa đăng nhập, dữ liệu này gắn với một mã ngẫu nhiên lưu trên trình duyệt, không chứa thông tin cá nhân.',
          'Nội dung trò chuyện với Trợ lý AI, được lưu để trợ lý hiểu các câu hỏi tiếp theo trong cùng cuộc trò chuyện.',
        ],
      },
      {
        h: '2. Mục đích sử dụng',
        ul: [
          'Xử lý đơn hàng, giao hàng, thanh toán và xuất hóa đơn.',
          'Gửi mã OTP xác nhận đăng ký, đặt lại mật khẩu và các thông báo cần thiết về tài khoản.',
          'Gợi ý sản phẩm "được xem nhiều", "bán chạy" và cải thiện chất lượng tư vấn. Các số liệu này chỉ dùng ở dạng thống kê tổng hợp.',
          'Giúp cửa hàng biết sản phẩm nào được quan tâm để nhập hàng phù hợp.',
        ],
      },
      {
        h: '3. Cách chúng tôi bảo vệ thông tin',
        ul: [
          'Mật khẩu được mã hóa một chiều trước khi lưu. Không ai, kể cả nhân viên quản lý, xem được mật khẩu của bạn.',
          'Phiên đăng nhập dùng mã xác thực có thời hạn và bị vô hiệu hóa ngay khi bạn đăng xuất hoặc đổi mật khẩu.',
          'NOVATECH không lưu số thẻ, ngày hết hạn hay mã CVV của thẻ thanh toán.',
          'Mã OTP chỉ có hiệu lực 5 phút và bị khóa nếu nhập sai quá 5 lần.',
          'Mọi thao tác thay đổi dữ liệu trong khu vực quản trị đều được ghi nhật ký để kiểm tra khi cần.',
        ],
      },
      {
        h: '4. Thời gian lưu trữ',
        ul: [
          'Thông tin tài khoản và đơn hàng được lưu trong suốt thời gian tài khoản còn hoạt động, phục vụ tra cứu đơn và bảo hành.',
          'Lịch sử trò chuyện với Trợ lý AI tự động xóa sau 7 ngày.',
          'Dữ liệu xem sản phẩm và tìm kiếm tự động xóa sau 90 ngày.',
        ],
      },
      {
        h: '5. Chia sẻ thông tin',
        p: [
          'NOVATECH không bán hay cho thuê thông tin cá nhân của bạn. Thông tin chỉ được chia sẻ ở mức cần thiết với đơn vị vận chuyển để giao hàng, hoặc với cơ quan nhà nước có thẩm quyền khi có yêu cầu theo quy định của pháp luật.',
        ],
      },
      {
        h: '6. Quyền của bạn',
        ul: [
          'Xem và cập nhật thông tin cá nhân, địa chỉ, ảnh đại diện trong trang Tài khoản.',
          'Đổi mật khẩu bất cứ lúc nào.',
          'Liên hệ cửa hàng để yêu cầu khóa tài khoản hoặc hỏi về dữ liệu của bạn.',
        ],
      },
    ],
  },
];

export const SUPPORT_PAGES = PAGES.map(({ slug, title }) => ({ slug, title, to: `/support/${slug}` }));

function Section({ s }) {
  return (
    <section className="space-y-3">
      <h2 className="text-lg font-semibold text-gray-900">{s.h}</h2>
      {s.p?.slice(0, s.table ? 0 : undefined).map((t, i) => <p key={i}>{t}</p>)}
      {s.ul && (
        <ul className="list-disc space-y-1.5 pl-5 marker:text-green-600">
          {s.ul.map((t, i) => <li key={i}>{t}</li>)}
        </ul>
      )}
      {s.ol && (
        <ol className="list-decimal space-y-1.5 pl-5 marker:font-semibold marker:text-green-700">
          {s.ol.map((t, i) => <li key={i}>{t}</li>)}
        </ol>
      )}
      {s.table && (
        <div className="overflow-x-auto rounded-lg border border-gray-200">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 text-gray-600">
              <tr>{s.table.head.map((h) => <th key={h} className="px-4 py-2.5 font-medium">{h}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {s.table.rows.map((r) => (
                <tr key={r[0]}>
                  <td className="whitespace-nowrap px-4 py-2.5 font-medium text-gray-900">{r[0]}</td>
                  <td className="px-4 py-2.5">{r[1]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {s.table && s.p?.map((t, i) => <p key={i}>{t}</p>)}
    </section>
  );
}

export default function SupportPage() {
  const { slug } = useParams();
  const { isAuthenticated } = useAuth();
  const page = PAGES.find((p) => p.slug === slug);

  useEffect(() => {
    document.title = `${page ? page.title : 'Hỗ trợ khách hàng'} – NOVATECH`;
    window.scrollTo(0, 0);
  }, [page]);

  const navCls = ({ isActive }) =>
    `block rounded-lg px-3 py-2 text-sm transition ${
      isActive ? 'bg-green-50 font-semibold text-green-700' : 'text-gray-700 hover:bg-gray-50 hover:text-gray-900'
    }`;

  return (
    <div className="mx-auto max-w-container px-6 py-8">
      <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-1.5 text-sm text-gray-500">
        <Link to="/" className="hover:text-green-700">Trang chủ</Link>
        <ChevronRight size={14} aria-hidden="true" />
        <span>Hỗ trợ khách hàng</span>
        {page && (
          <>
            <ChevronRight size={14} aria-hidden="true" />
            <span className="text-gray-900">{page.title}</span>
          </>
        )}
      </nav>

      <div className="grid gap-8 lg:grid-cols-[240px_1fr]">
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <p className="mb-2 px-3 text-xs font-semibold uppercase tracking-wide text-gray-500">Hỗ trợ khách hàng</p>
          <nav className="space-y-0.5">
            <NavLink to="/about" className={navCls}>Về chúng tôi</NavLink>
            {SUPPORT_PAGES.map((p) => (
              <NavLink key={p.slug} to={p.to} className={navCls}>{p.title}</NavLink>
            ))}
          </nav>
        </aside>

        <article className="min-w-0 rounded-xl border border-gray-200 bg-white p-6 sm:p-10">
          {!page ? (
            <div className="py-10 text-center">
              <h1 className="text-2xl font-bold text-gray-900">Không tìm thấy trang hỗ trợ</h1>
              <p className="mt-2 text-gray-600">Vui lòng chọn một mục ở danh sách bên trái.</p>
            </div>
          ) : (
            <>
              <header className="border-b border-gray-100 pb-6">
                <h1 className="text-[28px] font-bold leading-tight text-gray-900 sm:text-[32px]">{page.title}</h1>
                <p className="mt-1 text-sm text-gray-500">Cập nhật lần cuối: {UPDATED}</p>
                <p className="mt-4 text-[15px] leading-7 text-gray-700">{page.intro}</p>
              </header>

              <div className="mt-8 max-w-3xl space-y-8 text-[15px] leading-7 text-gray-700">
                {page.sections.map((s) => <Section key={s.h} s={s} />)}

                {page.cta && (
                  <div className="flex flex-wrap gap-3 rounded-lg bg-green-50 p-5">
                    <p className="w-full text-sm text-green-900">
                      {isAuthenticated ? 'Xem ngay các đơn hàng của bạn:' : 'Đăng nhập để xem các đơn hàng của bạn:'}
                    </p>
                    <Link
                      to="/orders"
                      className="inline-flex h-10 items-center rounded-lg bg-green-600 px-4 text-sm font-semibold text-white hover:bg-green-700"
                    >
                      Đơn hàng của tôi
                    </Link>
                    {!isAuthenticated && (
                      <Link
                        to="/register"
                        className="inline-flex h-10 items-center rounded-lg border border-gray-300 bg-white px-4 text-sm font-semibold text-gray-900 hover:bg-gray-50"
                      >
                        Tạo tài khoản
                      </Link>
                    )}
                  </div>
                )}
              </div>

              <footer className="mt-10 rounded-lg border border-gray-200 bg-gray-50 p-5 text-sm text-gray-700">
                <p className="font-semibold text-gray-900">Cần hỗ trợ thêm?</p>
                <ul className="mt-3 space-y-2">
                  <li className="flex gap-2"><Phone size={16} className="mt-0.5 shrink-0 text-green-700" aria-hidden="true" /> Hotline: {CONTACT.hotline} ({CONTACT.hours})</li>
                  <li className="flex gap-2"><Mail size={16} className="mt-0.5 shrink-0 text-green-700" aria-hidden="true" /> Email: {CONTACT.email}</li>
                  <li className="flex gap-2"><MapPin size={16} className="mt-0.5 shrink-0 text-green-700" aria-hidden="true" /> {CONTACT.address}</li>
                </ul>
              </footer>
            </>
          )}
        </article>
      </div>
    </div>
  );
}
