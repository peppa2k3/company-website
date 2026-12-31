export const locales=['vi','en','zh'] as const;
export type Locale = typeof locales[number];
export const isLocale=(v:string):v is Locale=>locales.includes(v as Locale);
export const sections=['about','products','technology','culture','gallery','news','careers','contact'] as const;
export type Section=typeof sections[number];
type T={vi:string;en:string;zh:string};
export const tr=(v:T,lang:Locale)=>v[lang];
export const label=(vi:string,en:string,zh:string):T=>({vi,en,zh});
export const site={
 name:'VINA FIBER',
 short:'VF',
 fullName:label('VINA FIBER INDUSTRIAL','VINA FIBER INDUSTRIAL','VINA FIBER 工业'),
 description:label('Website mẫu giới thiệu doanh nghiệp sản xuất sợi polyester và hạt nhựa PET, công nghệ, văn hóa và giải pháp vật liệu.','An illustrative industrial website for polyester yarn and PET resin, technology, culture and materials solutions.','聚酯纤维与PET树脂制造企业示范网站，展示产品、技术、企业文化和材料解决方案。'),
 email:'hello@example.com',
 phone:label('Liên hệ cập nhật sau','Contact details to be updated','联系方式待更新'),
 address:label('Khu công nghiệp tại Việt Nam (thông tin mẫu)','Industrial park, Vietnam (illustrative)','越南工业园区（示例）'),
};
export const sectionSlugs:Record<Locale,Record<Section,string>>={
 vi:{about:'gioi-thieu',products:'san-pham',technology:'cong-nghe',culture:'van-hoa-doanh-nghiep',gallery:'thu-vien-hinh',news:'tin-tuc',careers:'tuyen-dung',contact:'lien-he'},
 en:{about:'about',products:'products',technology:'technology',culture:'culture',gallery:'gallery',news:'news',careers:'careers',contact:'contact'},
 zh:{about:'about',products:'products',technology:'technology',culture:'culture',gallery:'gallery',news:'news',careers:'careers',contact:'contact'},
};
export const navLabels:Record<Section,T>={
 about:label('Giới thiệu','About us','关于我们'),
 products:label('Sản phẩm','Products','产品中心'),
 technology:label('Công nghệ','Technology','生产技术'),
 culture:label('Văn hóa doanh nghiệp','Culture','企业文化'),
 gallery:label('Thư viện hình','Gallery','图片库'),
 news:label('Tin tức','News','新闻资讯'),
 careers:label('Tuyển dụng','Careers','人才招聘'),
 contact:label('Liên hệ','Contact','联系'),
};
export const sectionFor=(lang:Locale,slug:string)=>sections.find(s=>sectionSlugs[lang][s]===slug);
export const pathFor=(lang:Locale,section?:Section,slug?:string)=>'/'+lang+(section?'/'+sectionSlugs[lang][section]:'')+(slug?'/'+slug:'');
export const text={
 home:label('Trang chủ','Home','首页'),
 view:label('Tìm hiểu thêm','Learn more','了解更多'),
 allProducts:label('Khám phá sản phẩm','Explore products','探索产品'),
 contact:label('Kết nối với chúng tôi','Get in touch','联系我们'),
 welcome:label('VỀ VINA FIBER','ABOUT VINA FIBER','关于 VINA FIBER'),
 heroEyebrow:label('VẬT LIỆU CHO TƯƠNG LAI','MATERIALS FOR TOMORROW','面向未来的材料'),
 heroTitle:label('Nâng tầm chất lượng.\nKiến tạo giá trị bền vững.','Elevating quality.\nCreating lasting value.','提升品质。\n创造长远价值。'),
 heroBody:label('Giải pháp sợi polyester và nhựa PET cho chuỗi sản xuất hiện đại. Đồng hành cùng đối tác từ chất lượng nguyên liệu đến giá trị thành phẩm.','Polyester yarn and PET solutions for the modern supply chain. Partnering from material quality to finished product value.','提供面向现代供应链的聚酯纤维和PET解决方案，从原材料品质到成品价值，与客户携手同行。'),
 aboutTitle:label('Chất lượng bắt đầu từ những sợi nhỏ nhất.','Quality starts with every filament.','品质始于每一根纤维。'),
 aboutBody:label('VINA FIBER là thương hiệu minh họa cho mô hình doanh nghiệp công nghiệp hiện đại. Từ kiểm soát nguyên liệu đến sản xuất và dịch vụ kỹ thuật, chúng tôi hướng đến một quy trình nhất quán, an toàn và có trách nhiệm.','VINA FIBER is an illustrative brand for a modern industrial enterprise. From raw material control to manufacturing and technical support, the focus is on consistent, safe and responsible processes.','VINA FIBER 是现代工业企业的示范品牌。从原材料控制、生产到技术支持，我们关注一致、安全和负责任的流程。'),
 expertise:label('Năng lực sản xuất','Manufacturing expertise','制造实力'),
 productsTitle:label('Giải pháp vật liệu cho từng ứng dụng','Materials for every application','面向不同应用的材料'),
 productsDesc:label('Danh mục sợi polyester và hạt nhựa PET đáp ứng đa dạng nhu cầu dệt may, gia công và sản xuất công nghiệp.','A portfolio of polyester yarns and PET resin for textile, processing and industrial manufacturing needs.','为纺织、加工和工业制造提供多样化聚酯纤维与PET树脂产品。'),
 qualityTitle:label('Bốn nền tảng của chất lượng','Four pillars of quality','品质的四大基石'),
 peopleTitle:label('Con người là giá trị cốt lõi','People at the heart','以人为本'),
 peopleBody:label('Môi trường làm việc an toàn, tinh thần hợp tác và phát triển năng lực tạo nên nền tảng cho sự phát triển lâu dài.','A safe workplace, collaboration and capability development form the basis for long-term progress.','安全的工作环境、协作精神和能力培养构成长远发展的基础。'),
 newsTitle:label('Tin tức & góc nhìn','News & insights','新闻与洞察'),
 moreNews:label('Xem tất cả tin tức','All news','查看所有新闻'),
 ctaTitle:label('Cùng tạo ra giá trị mới.','Let’s create new value.','共同创造新价值。'),
 ctaBody:label('Trao đổi nhu cầu kỹ thuật và sản phẩm phù hợp với doanh nghiệp của bạn.','Discuss technical needs and suitable products for your business.','沟通您的技术需求与适合的产品方案。'),
 footerDemo:label('Website mẫu · Hình ảnh minh họa, không phải website chính thức của Billion.','Demo website · Illustrative imagery, not Billion’s official website.','示范网站 · 图片为示意，非 Billion 官方网站。'),
 productCategory:label('DÒNG SẢN PHẨM','PRODUCT RANGE','产品系列'),
 productSpecs:label('Đặc điểm và ứng dụng','Features and applications','特点与应用'),
 related:label('Khám phá thêm','Explore more','了解更多'),
 galleryDisclaimer:label('Tất cả hình ảnh dưới đây là minh họa được tạo riêng cho bản mẫu, không phải ảnh nhà máy thực tế.','These original illustrations were created for the demo and do not depict an actual factory.','以下为示范网站专门创建的示意图片，并非实际工厂照片。'),
 noJobs:label('Thông tin tuyển dụng sẽ được cập nhật khi có vị trí chính thức.','Recruitment information will be updated when official vacancies are available.','正式职位公布后将更新招聘信息。'),
 formTitle:label('Gửi yêu cầu tư vấn','Send an enquiry','发送咨询'),
 formName:label('Họ và tên','Full name','姓名'),
 formCompany:label('Công ty','Company','公司'),
 formEmail:label('Email','Email','电子邮箱'),
 formMessage:label('Nội dung yêu cầu','Message','咨询内容'),
 formSubmit:label('Gửi yêu cầu','Send enquiry','提交咨询'),
 formSending:label('Đang gửi…','Sending…','发送中…'),
 formSuccess:label('Đã lưu yêu cầu. Cảm ơn bạn!','Your enquiry was saved. Thank you!','咨询已保存，谢谢！'),
 formInvalid:label('Kiểm tra họ tên, địa chỉ email và nội dung ít nhất 10 ký tự sau khi bỏ khoảng trắng ở hai đầu.','Check your name, email and message (at least 10 characters after trimming).','请检查姓名、邮箱和内容（去除首尾空格后至少10个字符）。'),
 formLimited:label('Đã đạt giới hạn gửi. Vui lòng thử lại sau một phút.','Too many requests. Try again in one minute.','提交次数过多，请一分钟后重试。'),
 formUnavailable:label('Hiện chưa thể lưu yêu cầu. Vui lòng thử lại sau.','Unable to save your enquiry right now. Please try again later.','暂时无法保存咨询，请稍后重试。'),
 formError:label('Chưa gửi được. Vui lòng kiểm tra thông tin hoặc thử lại.','Unable to submit. Please check your details or try again.','未能提交。请检查信息或稍后重试。'),
 formPrivacy:label('Thông tin được lưu trên máy chủ để quản trị viên xử lý. Nếu bật thông báo email, thư chỉ chứa mã yêu cầu và liên kết quản trị, không chứa thông tin bạn nhập.','Your enquiry is stored on the server for administrators to process. If email alerts are enabled, they contain only the enquiry ID and admin link, not the information you entered.','咨询信息保存在服务器上供管理员处理。如启用邮件提醒，邮件仅包含咨询编号和管理链接，不包含您输入的信息。'),
 notFound:label('Không tìm thấy trang','Page not found','找不到页面'),
 backHome:label('Về trang chủ','Back to homepage','返回首页'),
};
export const pageInfo:Record<Section,{title:T;description:T;eyebrow:T}>={
 about:{title:label('Kiến tạo niềm tin từ chất lượng','Built on quality and trust','以品质建立信任'),description:label('Tầm nhìn, định hướng phát triển và nền tảng vận hành của doanh nghiệp.','Our vision, development direction and operating foundations.','企业愿景、发展方向与运营基础。'),eyebrow:navLabels.about},
 products:{title:label('Sản phẩm và giải pháp','Products & solutions','产品与解决方案'),description:text.productsDesc,eyebrow:navLabels.products},
 technology:{title:label('Công nghệ cho sản xuất hiện đại','Technology for modern manufacturing','面向现代制造的技术'),description:label('Từ tổ chức quy trình đến kiểm soát chất lượng, hướng tới sản xuất hiệu quả và nhất quán.','From process organisation to quality control, toward efficient and consistent manufacturing.','从流程组织到质量控制，致力于高效、一致的制造。'),eyebrow:navLabels.technology},
 culture:{title:label('Phát triển cùng con người','Growing with people','与人才共同成长'),description:text.peopleBody,eyebrow:navLabels.culture},
 gallery:{title:label('Góc nhìn sản xuất','A view of industry','制造业图景'),description:text.galleryDisclaimer,eyebrow:navLabels.gallery},
 news:{title:label('Tin tức và góc nhìn công nghiệp','Industrial news & insights','工业新闻与洞察'),description:label('Thông tin về công nghệ, quản lý chất lượng và phát triển năng lực trong sản xuất.','Insights into technology, quality management and skills development.','了解技术、质量管理及制造能力发展。'),eyebrow:navLabels.news},
 careers:{title:label('Cơ hội phát triển nghề nghiệp','Build your career','职业发展机会'),description:label('Tìm hiểu môi trường và định hướng phát triển đội ngũ trong mô hình doanh nghiệp công nghiệp.','Learn about the workplace and people-development philosophy of an industrial enterprise.','了解工业企业的工作环境和人才发展理念。'),eyebrow:navLabels.careers},
 contact:{title:label('Kết nối để cùng phát triển','Connect and grow together','携手共进'),description:text.ctaBody,eyebrow:navLabels.contact},
};
export type Product={slug:string;code:string;name:T;summary:T;features:T[];image:string};
export const products:Product[]=[
 {slug:'poy',code:'POY',name:label('Sợi polyester POY','Polyester POY','聚酯预取向丝 POY'),summary:label('Sợi tiền định hướng dùng làm nguyên liệu cho quá trình kéo giãn và tạo kết cấu.','Partially oriented yarn for subsequent drawing and texturing.','用于后续牵伸与加弹工艺的预取向丝。'),features:[label('Nguyên liệu cho các công đoạn dệt – kéo sợi tiếp theo.','Feedstock for downstream textile processing.','适用于后续纺织加工。'),label('Quy cách và thông số kỹ thuật được xác nhận theo yêu cầu.','Specifications are confirmed for each application.','具体规格根据应用需求确认。')],image:'/images/spools.webp'},
 {slug:'fdy',code:'FDY',name:label('Sợi polyester FDY','Polyester FDY','聚酯全拉伸丝 FDY'),summary:label('Sợi kéo giãn hoàn toàn, phù hợp cho các ứng dụng dệt trực tiếp.','Fully drawn yarn suited for direct weaving and knitting applications.','适用于直接织造和针织应用的全拉伸丝。'),features:[label('Phù hợp quy trình dệt thẳng và gia công vải.','For direct weaving and fabric processing.','适用于直接织造与面料加工。'),label('Thông số độ mảnh và bề mặt theo cấu hình sản phẩm.','Denier and finish vary by product specification.','纤度与表面特性按产品规格确定。')],image:'/images/fdy.webp'},
 {slug:'dty',code:'DTY',name:label('Sợi polyester DTY','Polyester DTY','聚酯拉伸变形丝 DTY'),summary:label('Sợi tạo kết cấu với độ co giãn và cấu trúc bề mặt phù hợp nhiều ứng dụng.','Draw textured yarn offering texture and elasticity for diverse applications.','适用于多种用途、具有纹理和弹性的拉伸变形丝。'),features:[label('Ứng dụng đa dạng trong dệt may và vật liệu vải.','Applications across apparel and fabric materials.','广泛用于服装与面料。'),label('Trao đổi yêu cầu kỹ thuật với bộ phận sản phẩm.','Discuss technical requirements with the product team.','与产品团队沟通技术要求。')],image:'/images/dty.webp'},
 {slug:'pet',code:'PET',name:label('Hạt nhựa PET','PET resin','PET 聚酯切片'),summary:label('Nguyên liệu nhựa polyester dạng hạt cho các chuỗi gia công công nghiệp.','Polyester resin pellets for industrial processing supply chains.','用于工业加工供应链的聚酯树脂颗粒。'),features:[label('Quy cách theo nhu cầu sản xuất và gia công.','Specifications based on manufacturing and conversion needs.','根据生产或加工需求确定规格。'),label('Yêu cầu về chất lượng và chứng từ được xác nhận ở từng đơn hàng.','Quality and documentation requirements are confirmed per order.','每个订单确认质量和文件要求。')],image:'/images/pellets.webp'}
];
export const features=[
 {icon:'layers',title:label('Năng lực sản xuất','Manufacturing capability','制造能力'),body:label('Tổ chức sản xuất theo quy trình, hướng tới sự ổn định và khả năng đáp ứng.','Process-led manufacturing focused on consistency and responsiveness.','以流程为导向，关注一致性和响应能力。')},
 {icon:'gear',title:label('Công nghệ hiện đại','Modern technology','现代技术'),body:label('Tập trung vào kiểm soát quy trình và cải tiến kỹ thuật.','Focused on process control and technical improvement.','专注流程控制与技术改进。')},
 {icon:'shield',title:label('Chất lượng nhất quán','Consistent quality','一致品质'),body:label('Theo dõi thông số nguyên liệu và sản phẩm trong từng công đoạn.','Monitoring material and product parameters throughout production.','在各生产环节监控原料与产品参数。')},
 {icon:'people',title:label('Đội ngũ chuyên nghiệp','Professional team','专业团队'),body:label('Phát triển kỹ năng, an toàn và tinh thần hợp tác.','Developing skills, safety and a collaborative mindset.','培养技能、安全意识和协作精神。')},
] as const;
export const articles=[
 {slug:'quality-control',category:label('Công nghệ','Technology','技术'),title:label('Kiểm soát chất lượng từ nguyên liệu đến thành phẩm','Quality control from input to finished product','从原料到成品的质量控制'),summary:label('Một quy trình quản lý chất lượng hiệu quả bắt đầu từ các tiêu chí rõ ràng và khả năng truy xuất.','An effective quality process begins with clear criteria and traceability.','有效的质量管理始于明确的标准与可追溯性。'),body:[label('Trong sản xuất sợi và nhựa, việc xác định yêu cầu kỹ thuật của nguyên liệu là bước quan trọng để đảm bảo sản phẩm nhất quán.','In yarn and resin manufacturing, defining raw material requirements helps ensure consistent output.','在纤维和树脂制造中，明确原料技术要求有助于确保产品一致性。'),label('Theo dõi thông số tại từng công đoạn và lưu hồ sơ giúp phát hiện sai lệch sớm, hỗ trợ cải tiến quy trình.','Monitoring parameters and maintaining records at each stage helps identify deviations early and support process improvement.','在各阶段监控参数并维护记录，有助于及早发现偏差并改进流程。')],image:'/images/spools.webp'},
 {slug:'responsible-manufacturing',category:label('Phát triển bền vững','Sustainability','可持续发展'),title:label('Sản xuất có trách nhiệm và sử dụng tài nguyên hiệu quả','Responsible manufacturing and resource efficiency','负责任的制造与资源效率'),summary:label('Tối ưu quy trình và giảm lãng phí là những hướng tiếp cận thiết thực cho doanh nghiệp công nghiệp.','Process optimisation and waste reduction are practical approaches for industrial enterprises.','流程优化与减少浪费是工业企业的务实路径。'),body:[label('Doanh nghiệp có thể bắt đầu từ việc đo lường tiêu thụ năng lượng, nước và vật liệu, sau đó xác định các cơ hội cải tiến.','Enterprises can begin by measuring energy, water and material consumption, then identifying opportunities for improvement.','企业可以从测量能源、水和材料消耗开始，再确定改进机会。'),label('Các mục tiêu cụ thể và việc theo dõi thường xuyên giúp kết nối hoạt động sản xuất với trách nhiệm môi trường.','Defined goals and regular monitoring help connect manufacturing operations with environmental responsibility.','明确的目标和持续监控将制造运营与环境责任联系起来。')],image:'/images/factory.webp'},
 {slug:'skills-and-safety',category:label('Văn hóa','Culture','企业文化'),title:label('Phát triển năng lực và an toàn tại nơi làm việc','Skills development and workplace safety','技能发展与工作场所安全'),summary:label('Một môi trường làm việc tốt coi trọng đào tạo, phối hợp và ý thức an toàn.','A positive workplace values training, collaboration and safety awareness.','良好的工作环境重视培训、合作与安全意识。'),body:[label('Đào tạo theo vai trò và quy trình giúp nhân viên hiểu công việc, nhận diện nguy cơ và thực hiện thao tác đúng.','Role-based training and clear procedures help employees understand their tasks, recognise hazards and work correctly.','基于岗位的培训和明确流程帮助员工理解任务、识别风险并正确作业。'),label('Việc trao đổi kinh nghiệm giữa các bộ phận góp phần xây dựng văn hóa học hỏi liên tục.','Sharing experience across departments contributes to a culture of continuous learning.','跨部门经验交流有助于形成持续学习的文化。')],image:'/images/people.webp'},
];
export const gallery=[
 {image:'/images/factory.webp',alt:label('Minh họa khu nhà máy công nghiệp','Illustrative industrial campus','工业厂区示意图')},
 {image:'/images/spools.webp',alt:label('Minh họa sợi polyester trên dây chuyền','Illustration of polyester filament production','聚酯纤维生产示意图')},
 {image:'/images/pellets.webp',alt:label('Minh họa nguyên liệu hạt PET','Illustrative PET resin sample','PET树脂样品示意图')},
 {image:'/images/fdy.webp',alt:label('Minh họa sợi FDY','Illustrative FDY yarn','FDY纤维示意图')},
 {image:'/images/dty.webp',alt:label('Minh họa sợi DTY','Illustrative DTY yarn','DTY纤维示意图')},
 {image:'/images/people.webp',alt:label('Minh họa đội ngũ kỹ thuật','Illustrative technical team','技术团队示意图')},
];
