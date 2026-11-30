import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
    ArrowRight, Bot, Boxes, Cable, ChartColumn, CircleCheck, Cpu, CreditCard, Crown, Database,
    GraduationCap, Headphones, HeartHandshake, Keyboard, Laptop, Layers, LayoutDashboard, MessageSquareText,
    Monitor, Mouse, PackageSearch, PcCase, Quote, Rocket, Search, Server, ShieldCheck, Sparkles, Store,
    Target, Truck, Users,
} from 'lucide-react';

/* Trang "Về chúng tôi" — nội dung lấy từ báo cáo đề tài Nhóm 11 (NOVATECH). */

const display = "font-['Space_Grotesk',Inter,system-ui,sans-serif] tracking-[-0.02em]";

const STATS = [
    { value: '8', label: 'nhóm sản phẩm', note: 'Laptop, PC, màn hình, phụ kiện…' },
    { value: '3', label: 'nhóm người dùng', note: 'Guest · Customer · Manager' },
    { value: '24/7', label: 'trợ lý AI', note: 'Tư vấn theo nhu cầu và ngân sách' },
    { value: '4', label: 'thành viên', note: 'Nhóm 11 · DHKTPM19A' },
];

const CATEGORIES = [
    { icon: Laptop, name: 'Laptop' }, { icon: PcCase, name: 'Máy tính để bàn' }, { icon: Monitor, name: 'Màn hình' },
    { icon: Mouse, name: 'Chuột' }, { icon: Keyboard, name: 'Bàn phím' }, { icon: Headphones, name: 'Tai nghe' },
    { icon: Cpu, name: 'Linh kiện' }, { icon: Cable, name: 'Phụ kiện' },
];

const PROBLEMS = [
    {
        pain: 'Một chiếc laptop có hàng chục thông số, người dùng phổ thông khó biết thông số nào quan trọng với mình.',
        fix: 'Khách chỉ cần mô tả nhu cầu bằng câu nói bình thường, trợ lý AI chọn giúp và giải thích lý do.',
    },
    {
        pain: 'Bộ lọc theo hãng, giá, cấu hình chỉ hiệu quả khi người mua đã biết rõ mình cần gì.',
        fix: 'Vẫn có tìm kiếm, lọc và sắp xếp đầy đủ, cộng thêm gợi ý “bán chạy” và “được xem nhiều nhất”.',
    },
    {
        pain: 'Muốn được tư vấn phải chờ nhân viên hoặc tổng đài, phụ thuộc vào giờ làm việc.',
        fix: 'Trợ lý AI trả lời bất cứ lúc nào và chỉ gợi ý sản phẩm đang bán, còn hàng, đúng ngân sách.',
    },
    {
        pain: 'Tồn kho, đơn hàng, giao hàng và thanh toán nằm rời rạc; doanh thu phải tự cộng bằng tay.',
        fix: 'Mọi nghiệp vụ liên kết trong một hệ thống: trừ kho khi đặt, hoàn kho khi hủy, thống kê tự động.',
    },
];

const AI_STEPS = [
    { icon: MessageSquareText, title: 'Bạn kể nhu cầu', text: 'Ví dụ: “laptop cho sinh viên học lập trình, khoảng 20 triệu”.' },
    { icon: Database, title: 'Tìm trong kho thật', text: 'Hệ thống tìm sản phẩm gần nghĩa trong kho vector trên MongoDB Atlas.' },
    { icon: Bot, title: 'AI viết lời tư vấn', text: 'Mô hình ngôn ngữ chỉ dựa trên sản phẩm tìm được, kèm lý do phù hợp.' },
    { icon: CircleCheck, title: 'Chọn và mua ngay', text: 'Bấm xem chi tiết hoặc thêm vào giỏ ngay trong khung chat.' },
];

const AUDIENCES = [
    {
        icon: Search, role: 'Guest', title: 'Khách tham quan',
        items: ['Xem, tìm kiếm, lọc sản phẩm', 'Duyệt theo danh mục, thương hiệu', 'Xem sản phẩm bán chạy, xem nhiều', 'Đăng ký tài khoản bằng OTP email'],
    },
    {
        icon: Store, role: 'Customer', title: 'Khách hàng',
        items: ['Trò chuyện với trợ lý AI tư vấn', 'Giỏ hàng, đặt hàng, thanh toán COD hoặc thẻ', 'Theo dõi đơn và vận đơn', 'Xem, in hóa đơn; hủy đơn khi chưa giao'],
    },
    {
        icon: LayoutDashboard, role: 'Manager', title: 'Người quản lý',
        items: ['Sản phẩm, hình ảnh, tồn kho', 'Đơn hàng, giao hàng, thanh toán', 'Tài khoản và nhật ký thao tác', 'Thống kê doanh thu, bán chạy, sắp hết hàng'],
    },
];

const TECH = [
    { icon: Layers, group: 'Frontend', items: ['React 18', 'Vite', 'Tailwind CSS', 'React Router', 'Axios'] },
    { icon: Server, group: 'Backend', items: ['Java 17', 'Spring Boot 3.5', 'Spring Data JPA', 'Spring Security + JWT', 'MapStruct'] },
    { icon: Database, group: 'Dữ liệu', items: ['MySQL', 'Redis', 'MongoDB Atlas'] },
    { icon: Sparkles, group: 'AI', items: ['Spring AI', 'RAG + vector search', 'Groq', 'Google Gemini'] },
    { icon: Boxes, group: 'Dịch vụ', items: ['Cloudinary', 'Gmail SMTP'] },
];

const TEAM = [
    {
        name: 'Lê Thanh Tùng', id: '23656771', leader: true,
        modules: ['Tài khoản', 'Phân quyền', 'Danh mục'], icon: ShieldCheck,
        about: 'Xây dựng đăng ký, đăng nhập, OTP và phân quyền Guest – Customer – Manager; quản lý danh mục sản phẩm.',
        tone: 'from-[#0B5D3F] to-[#063B28]',
    },
    {
        name: 'Nguyễn Đức Thuận', id: '23650471',
        modules: ['Sản phẩm', 'Hình ảnh', 'Thương hiệu'], icon: PackageSearch,
        about: 'Phụ trách sản phẩm, hình ảnh lưu trên Cloudinary, thương hiệu, tồn kho cùng tìm kiếm và bộ lọc.',
        tone: 'from-[#12805A] to-[#0B5D3F]',
    },
    {
        name: 'Trầm Hồng Viên Thiệu', id: '23658881',
        modules: ['Thanh toán', 'Giao hàng', 'Thống kê'], icon: ChartColumn,
        about: 'Xử lý thanh toán COD và thẻ, phí vận chuyển và vận đơn, cùng trang thống kê doanh thu cho Manager.',
        tone: 'from-[#1F9D6B] to-[#0B5D3F]',
    },
    {
        name: 'Nguyễn Trần Phi Hoàng', id: '23711521',
        modules: ['Giỏ hàng', 'Đơn hàng', 'Hóa đơn'], icon: CreditCard,
        about: 'Làm giỏ hàng, luồng đặt hàng với trừ kho an toàn, quản lý trạng thái đơn và hóa đơn.',
        tone: 'from-[#2BB07A] to-[#12805A]',
    },
];

const ROADMAP = [
    { when: 'Ngắn hạn', items: ['Hoàn kho khi Manager hủy đơn', 'Mã giảm giá và email xác nhận đơn', 'Đánh giá, bình luận, so sánh sản phẩm'] },
    { when: 'Dài hạn', items: ['Cổng thanh toán và đơn vị vận chuyển thật', 'Triển khai Docker lên máy chủ đám mây', 'AI gợi ý theo lịch sử, tư vấn lắp ráp PC', 'Ứng dụng di động dùng chung API'] },
];

const initials = (name) => name.split(' ').slice(-2).map((w) => w[0]).join('').toUpperCase();

function Eyebrow({ children, light = false }) {
    return (
        <p className={`text-xs font-bold uppercase tracking-[0.18em] ${light ? 'text-[#3DDC84]' : 'text-[#0B5D3F]'}`}>{children}</p>
    );
}

function SectionHead({ eyebrow, title, children, center = false }) {
    return (
        <div className={`mb-10 max-w-2xl ${center ? 'mx-auto text-center' : ''}`}>
            <Eyebrow>{eyebrow}</Eyebrow>
            <h2 className={`mt-3 text-[30px] font-bold leading-tight text-[#063B28] sm:text-[36px] ${display}`}>{title}</h2>
            {children && <p className="mt-3 text-[15px] leading-relaxed text-[#4A5E54] sm:text-base">{children}</p>}
        </div>
    );
}

export default function AboutPage() {
    useEffect(() => {
        document.title = 'Về chúng tôi – NOVATECH';
        window.scrollTo(0, 0);
    }, []);

    return (
        <div className="mx-auto max-w-container space-y-20 px-6 py-6 font-[Inter,system-ui,sans-serif] text-[#13241C] lg:space-y-28">
            {/* ---------------- HERO ---------------- */}
            <section className="relative overflow-hidden rounded-[28px] bg-[#063B28] px-7 py-14 text-white sm:px-12 lg:px-16 lg:py-20">
                <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-24 size-[420px] rounded-full bg-[#0B5D3F] opacity-70 blur-2xl" />
                <div aria-hidden="true" className="pointer-events-none absolute -bottom-32 left-1/3 size-[360px] rounded-full bg-[#3DDC84] opacity-10 blur-3xl" />
                <div className="relative grid grid-cols-1 items-end gap-12 lg:grid-cols-[1.25fr_1fr]">
                    <div>
                        <Eyebrow light>Về chúng tôi</Eyebrow>
                        <h1 className={`mt-4 text-[36px] font-bold leading-[1.08] [text-wrap:balance] sm:text-[48px] lg:text-[52px] ${display}`}>
                            Mua thiết bị máy tính, <span className="whitespace-nowrap text-[#3DDC84]">không cần</span>{' '}
                            <span className="text-[#3DDC84]">là chuyên gia.</span>
                        </h1>
                        <p className="mt-6 max-w-xl text-[16px] leading-relaxed text-[#CDE6D7] sm:text-[17px]">
                            NOVATECH là website giới thiệu và bán thiết bị máy tính trực tuyến, có trợ lý AI tư vấn sản phẩm.
                            Bạn chỉ cần nói mình cần gì và có bao nhiêu tiền. Chúng tôi lo phần so sánh thông số.
                        </p>
                        <div className="mt-8 flex flex-wrap gap-3">
                            <Link to="/products" className="inline-flex min-h-12 items-center gap-2 rounded-full bg-[#3DDC84] px-6 text-[15px] font-bold text-[#063B28] transition hover:bg-[#5BE59A]">
                                Khám phá sản phẩm <ArrowRight size={16} aria-hidden="true" />
                            </Link>
                            <Link to="/ai-advisor" className="inline-flex min-h-12 items-center gap-2 rounded-full border border-white/30 px-6 text-[15px] font-semibold text-white transition hover:bg-white/10">
                                <Sparkles size={16} aria-hidden="true" /> Thử trợ lý AI
                            </Link>
                        </div>
                    </div>

                    <dl className="grid grid-cols-2 gap-3">
                        {STATS.map((s) => (
                            <div key={s.label} className="rounded-2xl border border-white/10 bg-white/[0.06] p-5 backdrop-blur-sm">
                                <dt className="sr-only">{s.label}</dt>
                                <dd>
                                    <span className={`block text-[40px] font-bold leading-none text-white ${display}`}>{s.value}</span>
                                    <span className="mt-2 block text-sm font-semibold text-[#3DDC84]">{s.label}</span>
                                    <span className="mt-1 block text-xs leading-snug text-[#A9CDB9]">{s.note}</span>
                                </dd>
                            </div>
                        ))}
                    </dl>
                </div>
            </section>

            {/* ---------------- CÂU CHUYỆN ---------------- */}
            <section className="grid grid-cols-1 items-center gap-10 lg:grid-cols-[1fr_1.1fr] lg:gap-16">
                <figure className="relative rounded-[28px] bg-[#E8F5EE] p-8 sm:p-10">
                    <Quote size={44} className="text-[#3DDC84]" aria-hidden="true" />
                    <blockquote className={`mt-4 text-[22px] font-semibold leading-snug text-[#063B28] sm:text-[26px] ${display}`}>
                        Muốn mua một chiếc laptop để học lập trình nhưng không biết chọn CPU nào, RAM bao nhiêu là đủ,
                        và với khoảng 20 triệu thì máy nào đáng tiền?
                    </blockquote>
                    <figcaption className="mt-6 flex items-center gap-3 text-sm text-[#4A5E54]">
                        <span className="flex size-10 items-center justify-center rounded-full bg-white text-[#0B5D3F]"><GraduationCap size={20} /></span>
                        Câu hỏi quen thuộc của chính sinh viên, và là lý do NOVATECH ra đời.
                    </figcaption>
                </figure>

                <div>
                    <Eyebrow>Câu chuyện của chúng tôi</Eyebrow>
                    <h2 className={`mt-3 text-[30px] font-bold leading-tight text-[#063B28] sm:text-[36px] ${display}`}>
                        Bắt đầu từ một câu hỏi rất đời thường
                    </h2>
                    <div className="mt-5 space-y-4 text-[15px] leading-relaxed text-[#3B4F45] sm:text-base">
                        <p>
                            Khi chọn đề tài cho môn Lập trình WWW, nhóm nhận ra các website bán hàng hiện nay có rất nhiều sản phẩm
                            và bộ lọc, nhưng người mua vẫn phải tự đọc từng bảng thông số, tự so sánh, rồi hỏi thêm bạn bè hoặc
                            nhân viên cửa hàng mới dám quyết định.
                        </p>
                        <p>
                            NOVATECH được xây dựng để thu hẹp khoảng cách đó. Khách gõ nhu cầu bằng lời bình thường, hệ thống tìm
                            trong kho hàng thật và gợi ý những sản phẩm <strong className="font-semibold text-[#063B28]">đang bán,
                            còn hàng và nằm trong ngân sách</strong>, kèm lời giải thích vì sao phù hợp.
                        </p>
                        <p>
                            Phía sau là một cửa hàng trực tuyến đầy đủ: giỏ hàng, đặt hàng, thanh toán, vận đơn, hóa đơn, cùng
                            trang quản trị giúp người quản lý nắm tồn kho và doanh thu theo thời gian thực.
                        </p>
                    </div>
                    <div className="mt-7 grid grid-cols-3 gap-3 border-t border-[#E3ECE6] pt-6">
                        {[
                            [Target, 'Sứ mệnh', 'Giúp mọi người chọn đúng công nghệ, ngay lần đầu.'],
                            [HeartHandshake, 'Cam kết', 'Minh bạch giá, cấu hình và tồn kho.'],
                            [Sparkles, 'Khác biệt', 'Tư vấn bằng AI dựa trên hàng thật.'],
                        ].map(([Icon, t, d]) => (
                            <div key={t}>
                                <Icon size={20} className="text-[#0B5D3F]" aria-hidden="true" />
                                <p className="mt-2 text-sm font-bold text-[#063B28]">{t}</p>
                                <p className="mt-1 text-xs leading-snug text-[#4A5E54] sm:text-[13px]">{d}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* ---------------- VẤN ĐỀ -> GIẢI PHÁP ---------------- */}
            <section>
                <SectionHead eyebrow="Vì sao có NOVATECH" title="Những bất cập chúng tôi muốn giải quyết">
                    Thiết bị máy tính là nhóm hàng người mua tìm hiểu rất kỹ vì giá trị lớn và dùng trong nhiều năm.
                    Nhưng cả người mua lẫn cửa hàng đều gặp khó.
                </SectionHead>
                <div className="grid gap-4 md:grid-cols-2">
                    {PROBLEMS.map((p, i) => (
                        <article key={i} className="group overflow-hidden rounded-2xl border border-[#E3ECE6] bg-white transition hover:-translate-y-0.5 hover:shadow-[0_12px_30px_rgba(6,59,40,0.08)]">
                            <div className="flex gap-3 border-b border-dashed border-[#E3ECE6] p-5">
                                <span className="h-fit shrink-0 whitespace-nowrap rounded-full bg-[#FEF2F2] px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-[#B91C1C]">Vấn đề</span>
                                <p className="text-[15px] leading-relaxed text-[#4A5E54]">{p.pain}</p>
                            </div>
                            <div className="flex gap-3 bg-[#F6FBF8] p-5">
                                <span className="h-fit shrink-0 whitespace-nowrap rounded-full bg-[#DCF7E8] px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-[#0B5D3F]">Giải pháp</span>
                                <p className="text-[15px] font-medium leading-relaxed text-[#063B28]">{p.fix}</p>
                            </div>
                        </article>
                    ))}
                </div>
            </section>

            {/* ---------------- AI TƯ VẤN ---------------- */}
            <section className="grid grid-cols-1 items-center gap-10 rounded-[28px] bg-[#0B5D3F] p-7 text-white sm:p-10 lg:grid-cols-2 lg:gap-14 lg:p-14">
                <div>
                    <Eyebrow light>Trợ lý AI</Eyebrow>
                    <h2 className={`mt-3 text-[30px] font-bold leading-tight sm:text-[36px] ${display}`}>Tư vấn như người am hiểu, dựa trên hàng có thật</h2>
                    <p className="mt-3 text-[15px] leading-relaxed text-[#CDE6D7]">
                        Trợ lý không trả lời chung chung. Nó dùng kỹ thuật RAG (sinh nội dung có truy xuất) để chỉ nói về những
                        sản phẩm cửa hàng đang có, và tự chuyển sang mô hình dự phòng khi dịch vụ chính gặp sự cố.
                    </p>
                    <ol className="mt-8 space-y-5">
                        {AI_STEPS.map((s, i) => (
                            <li key={s.title} className="flex gap-4">
                                <span className="relative flex size-11 shrink-0 items-center justify-center rounded-xl bg-white/10 text-[#3DDC84]">
                                    <s.icon size={20} aria-hidden="true" />
                                    <span className="absolute -right-1.5 -top-1.5 flex size-5 items-center justify-center rounded-full bg-[#3DDC84] text-[11px] font-bold text-[#063B28]">{i + 1}</span>
                                </span>
                                <div>
                                    <p className="font-semibold">{s.title}</p>
                                    <p className="mt-0.5 text-sm leading-relaxed text-[#CDE6D7]">{s.text}</p>
                                </div>
                            </li>
                        ))}
                    </ol>
                </div>

                {/* Minh hoạ hội thoại */}
                <div className="min-w-0 rounded-3xl bg-white p-5 text-[#13241C] shadow-[0_24px_60px_rgba(0,0,0,0.25)] sm:p-6" aria-label="Ví dụ hội thoại với trợ lý AI">
                    <div className="flex items-center gap-3 border-b border-[#E3ECE6] pb-4">
                        <span className="flex size-10 items-center justify-center rounded-full bg-[#0B5D3F] text-white"><Sparkles size={18} /></span>
                        <div>
                            <p className="text-sm font-bold text-[#063B28]">Trợ lý NOVATECH</p>
                            <p className="text-xs text-[#12805A]">Ví dụ minh hoạ</p>
                        </div>
                    </div>
                    <div className="space-y-3 pt-4 text-sm leading-relaxed">
                        <p className="ml-auto max-w-[85%] rounded-2xl rounded-br-md bg-[#0B5D3F] px-4 py-3 text-white">
                            Laptop cho sinh viên học lập trình, khoảng 20 triệu
                        </p>
                        <div className="max-w-[90%] rounded-2xl rounded-bl-md bg-[#F1F6F3] px-4 py-3 text-[#2E4A3C]">
                            Với mức 20 triệu, bạn nên ưu tiên <strong>RAM 16GB</strong> và <strong>SSD 512GB</strong> để chạy IDE
                            và máy ảo mượt. Đây là các mẫu đang còn hàng tại NOVATECH:
                        </div>
                        {[['Laptop văn phòng 14"', 'Nhẹ, pin lâu, hợp mang đi học'], ['Laptop 15.6" hiệu năng', 'CPU mạnh cho biên dịch, đa nhiệm']].map(([t, d]) => (
                            <div key={t} className="flex items-center gap-3 rounded-xl border border-[#E3ECE6] p-3">
                                <span className="flex size-11 items-center justify-center rounded-lg bg-[#E8F5EE] text-[#0B5D3F]"><Laptop size={20} /></span>
                                <div className="min-w-0 flex-1">
                                    <p className="truncate font-semibold text-[#063B28]">{t}</p>
                                    <p className="truncate text-xs text-[#4A5E54]">{d}</p>
                                </div>
                                <span className="rounded-full bg-[#E8F5EE] px-2.5 py-1 text-[11px] font-semibold text-[#0B5D3F]">Còn hàng</span>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* ---------------- DANH MỤC ---------------- */}
            <section>
                <SectionHead eyebrow="Sản phẩm" title="Đủ thứ cho góc làm việc và học tập" center>
                    Tám nhóm sản phẩm, mỗi món đều có hình ảnh, thông số, giá và tình trạng tồn kho rõ ràng.
                </SectionHead>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {CATEGORIES.map(({ icon: Icon, name }) => (
                        <Link key={name} to="/products" className="group flex items-center gap-3 rounded-2xl border border-[#E3ECE6] bg-white p-4 transition hover:border-[#3DDC84] hover:bg-[#F6FBF8]">
                            <span className="flex size-11 items-center justify-center rounded-xl bg-[#E8F5EE] text-[#0B5D3F] transition group-hover:bg-[#0B5D3F] group-hover:text-white">
                                <Icon size={20} aria-hidden="true" />
                            </span>
                            <span className="text-[15px] font-semibold text-[#063B28]">{name}</span>
                        </Link>
                    ))}
                </div>
            </section>

            {/* ---------------- ĐỐI TƯỢNG ---------------- */}
            <section>
                <SectionHead eyebrow="Dành cho ai" title="Một hệ thống, ba vai trò">
                    Mỗi nhóm người dùng có quyền riêng, được kiểm soát ở cả giao diện lẫn máy chủ.
                </SectionHead>
                <div className="grid gap-4 lg:grid-cols-3">
                    {AUDIENCES.map((a, i) => (
                        <article key={a.role} className={`rounded-3xl p-7 ${i === 1 ? 'bg-[#063B28] text-white' : 'border border-[#E3ECE6] bg-white'}`}>
                            <div className="flex items-center justify-between">
                                <span className={`flex size-12 items-center justify-center rounded-2xl ${i === 1 ? 'bg-white/10 text-[#3DDC84]' : 'bg-[#E8F5EE] text-[#0B5D3F]'}`}>
                                    <a.icon size={22} aria-hidden="true" />
                                </span>
                                <span className={`rounded-full px-3 py-1 font-mono text-xs font-semibold ${i === 1 ? 'bg-[#3DDC84] text-[#063B28]' : 'bg-[#F1F6F3] text-[#2E4A3C]'}`}>{a.role}</span>
                            </div>
                            <h3 className={`mt-5 text-xl font-bold ${display} ${i === 1 ? '' : 'text-[#063B28]'}`}>{a.title}</h3>
                            <ul className="mt-4 space-y-2.5">
                                {a.items.map((it) => (
                                    <li key={it} className={`flex gap-2 text-sm leading-relaxed ${i === 1 ? 'text-[#CDE6D7]' : 'text-[#4A5E54]'}`}>
                                        <CircleCheck size={16} className={`mt-0.5 shrink-0 ${i === 1 ? 'text-[#3DDC84]' : 'text-[#12805A]'}`} aria-hidden="true" />
                                        {it}
                                    </li>
                                ))}
                            </ul>
                        </article>
                    ))}
                </div>
            </section>

            {/* ---------------- ĐỘI NGŨ ---------------- */}
            <section aria-labelledby="about-team">
                <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
                    <div className="max-w-2xl">
                        <Eyebrow>Đội ngũ</Eyebrow>
                        <h2 id="about-team" className={`mt-3 text-[30px] font-bold leading-tight text-[#063B28] sm:text-[36px] ${display}`}>
                            Bốn người, mỗi người một mảnh ghép
                        </h2>
                        <p className="mt-3 text-[15px] leading-relaxed text-[#4A5E54] sm:text-base">
                            Nhóm 11, lớp DHKTPM19A, Khoa Công nghệ Thông tin – Trường Đại học Công nghiệp TP. HCM. Mỗi thành viên
                            làm trọn một module từ giao diện đến API, rồi kiểm thử chéo cho nhau.
                        </p>
                    </div>
                </div>

                <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
                    {TEAM.map((m) => (
                        <article key={m.id} className="group flex flex-col overflow-hidden rounded-3xl border border-[#E3ECE6] bg-white transition hover:-translate-y-1 hover:shadow-[0_18px_40px_rgba(6,59,40,0.10)]">
                            <div className={`relative h-36 bg-gradient-to-br ${m.tone}`}>
                                <m.icon size={120} strokeWidth={0.8} aria-hidden="true" className="absolute -bottom-6 -right-4 text-white/15 transition group-hover:scale-105" />
                                {m.leader && (
                                    <span className="absolute left-4 top-4 inline-flex items-center gap-1 rounded-full bg-[#3DDC84] px-2.5 py-1 text-[11px] font-bold text-[#063B28]">
                                        <Crown size={12} aria-hidden="true" /> Nhóm trưởng
                                    </span>
                                )}
                                <span className={`absolute -bottom-8 left-6 flex size-16 items-center justify-center rounded-2xl border-4 border-white bg-[#063B28] text-xl font-bold text-[#3DDC84] ${display}`}>
                                    {initials(m.name)}
                                </span>
                            </div>
                            <div className="flex flex-1 flex-col px-6 pb-6 pt-11">
                                <h3 className={`text-lg font-bold text-[#063B28] ${display}`}>{m.name}</h3>
                                <p className="mt-0.5 font-mono text-xs text-[#6B7F75]">MSSV {m.id}</p>
                                <p className="mt-3 flex-1 text-sm leading-relaxed text-[#4A5E54]">{m.about}</p>
                                <div className="mt-4 flex flex-wrap gap-1.5">
                                    {m.modules.map((mod) => (
                                        <span key={mod} className="rounded-full bg-[#E8F5EE] px-2.5 py-1 text-xs font-semibold text-[#0B5D3F]">{mod}</span>
                                    ))}
                                </div>
                            </div>
                        </article>
                    ))}
                </div>
            </section>

            {/* ---------------- CÔNG NGHỆ ---------------- */}
            <section className="rounded-[28px] border border-[#E3ECE6] bg-[#F6FBF8] p-7 sm:p-10 lg:p-14">
                <div className="grid gap-10 lg:grid-cols-[0.9fr_1.4fr]">
                    <div>
                        <Eyebrow>Công nghệ</Eyebrow>
                        <h2 className={`mt-3 text-[30px] font-bold leading-tight text-[#063B28] sm:text-[34px] ${display}`}>Xây trên nền tảng vững chắc</h2>
                        <p className="mt-3 text-[15px] leading-relaxed text-[#4A5E54]">
                            Frontend và Backend là hai dự án riêng, chỉ trao đổi qua RESTful API. Nhờ vậy từng module được phát
                            triển độc lập, và sau này có thể dùng lại nguyên bộ API cho ứng dụng di động.
                        </p>
                        <ul className="mt-6 space-y-2 text-sm text-[#2E4A3C]">
                            {['Mật khẩu băm BCrypt, xác thực JWT, thu hồi token bằng Redis', 'Trừ kho trong giao dịch có khóa dòng, hoàn kho khi khách hủy', 'Xử lý lỗi tập trung, phản hồi API thống nhất'].map((t) => (
                                <li key={t} className="flex gap-2"><ShieldCheck size={16} className="mt-0.5 shrink-0 text-[#12805A]" aria-hidden="true" />{t}</li>
                            ))}
                        </ul>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                        {TECH.map((t) => (
                            <div key={t.group} className="rounded-2xl border border-[#E3ECE6] bg-white p-5 last:sm:col-span-2">
                                <div className="flex items-center gap-2">
                                    <t.icon size={18} className="text-[#0B5D3F]" aria-hidden="true" />
                                    <p className="text-sm font-bold text-[#063B28]">{t.group}</p>
                                </div>
                                <div className="mt-3 flex flex-wrap gap-1.5">
                                    {t.items.map((it) => (
                                        <span key={it} className="rounded-lg border border-[#E3ECE6] bg-[#F6FBF8] px-2.5 py-1 text-xs font-medium text-[#2E4A3C]">{it}</span>
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* ---------------- ĐỊNH HƯỚNG ---------------- */}
            <section>
                <SectionHead eyebrow="Chặng đường tiếp theo" title="NOVATECH vẫn đang lớn lên">
                    Phiên bản hiện tại đã đủ vòng đời mua bán, nhưng còn những điều chúng tôi muốn làm tốt hơn.
                </SectionHead>
                <div className="grid gap-4 md:grid-cols-2">
                    {ROADMAP.map((r, i) => (
                        <div key={r.when} className="relative rounded-3xl border border-[#E3ECE6] bg-white p-7">
                            <div className="flex items-center gap-3">
                                <span className={`flex size-10 items-center justify-center rounded-xl ${i ? 'bg-[#063B28] text-[#3DDC84]' : 'bg-[#E8F5EE] text-[#0B5D3F]'}`}>
                                    {i ? <Rocket size={18} aria-hidden="true" /> : <Target size={18} aria-hidden="true" />}
                                </span>
                                <h3 className={`text-lg font-bold text-[#063B28] ${display}`}>{r.when}</h3>
                            </div>
                            <ul className="mt-5 space-y-3 border-l-2 border-dashed border-[#CDE6D7] pl-5">
                                {r.items.map((it) => (
                                    <li key={it} className="relative text-[15px] text-[#3B4F45] before:absolute before:-left-[27px] before:top-2 before:size-2.5 before:rounded-full before:bg-[#3DDC84]">{it}</li>
                                ))}
                            </ul>
                        </div>
                    ))}
                </div>
            </section>

            {/* ---------------- CTA ---------------- */}
            <section className="relative overflow-hidden rounded-[28px] bg-[#063B28] px-7 py-12 text-center text-white sm:px-12 lg:py-16">
                <div aria-hidden="true" className="pointer-events-none absolute -left-20 -top-20 size-72 rounded-full bg-[#3DDC84] opacity-10 blur-3xl" />
                <Users size={36} className="relative mx-auto text-[#3DDC84]" aria-hidden="true" />
                <h2 className={`relative mx-auto mt-4 max-w-2xl text-[28px] font-bold leading-tight sm:text-[38px] ${display}`}>
                    Sẵn sàng tìm thiết bị phù hợp với bạn?
                </h2>
                <p className="relative mx-auto mt-3 max-w-xl text-[15px] text-[#CDE6D7]">
                    Duyệt sản phẩm theo cách quen thuộc, hoặc kể cho trợ lý AI nghe bạn cần gì.
                </p>
                <div className="relative mt-8 flex flex-wrap justify-center gap-3">
                    <Link to="/products" className="inline-flex min-h-12 items-center gap-2 rounded-full bg-white px-6 text-[15px] font-bold text-[#063B28] hover:bg-[#E8F5EE]">
                        Xem sản phẩm <ArrowRight size={16} aria-hidden="true" />
                    </Link>
                    <Link to="/ai-advisor" className="inline-flex min-h-12 items-center gap-2 rounded-full bg-[#3DDC84] px-6 text-[15px] font-bold text-[#063B28] hover:bg-[#5BE59A]">
                        <Sparkles size={16} aria-hidden="true" /> Hỏi trợ lý AI
                    </Link>
                </div>
                <p className="relative mt-10 text-xs text-[#A9CDB9]">
                    Đồ án môn Lập trình WWW (Java) · Giảng viên hướng dẫn: ThS. Đặng Thị Thu Hà · Nhóm 11 – DHKTPM19A · IUH 2026
                </p>
            </section>
        </div>
    );
}
