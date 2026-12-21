// =========================================================================
// DATA.JS - DỮ LIỆU NGỮ ÂM HỌC HANYU PINYIN (KHẨU HÌNH VẬT LÝ CHUẨN)
// =========================================================================

const TONES = [
  {
    id: 1, label: 'Thanh 1', pitch: '55 • Cao đều',
    path: 'M 10 14 L 90 14',
    demoPy: 'mā', demoHz: '妈', demoMean: 'Mẹ',
    desc: 'Giữ cao độ ổn định ở mức cao nhất của giọng (bậc 5→5), kéo dài đều, không lên cũng không xuống.'
  },
  {
    id: 2, label: 'Thanh 2', pitch: '35 • Đi lên',
    path: 'M 10 38 L 90 14',
    demoPy: 'má', demoHz: '麻', demoMean: 'Cây gai / Tê',
    desc: 'Bắt đầu từ mức trung bình (bậc 3) nâng giọng đi lên dứt khoát tới mức cao nhất (bậc 5), không ngừng giữa chừng.'
  },
  {
    id: 3, label: 'Thanh 3', pitch: '214 • Hạ trầm',
    path: 'M 10 36 Q 42 54 90 22',
    demoPy: 'mǎ', demoHz: '马', demoMean: 'Con ngựa',
    desc: 'Hạ giọng xuống đáy thấp nhất (2→1) rồi nâng nhẹ (→4) khi đọc đơn lẻ. Trong câu nối tiếp chỉ giữ phần trầm thấp (2→1).'
  },
  {
    id: 4, label: 'Thanh 4', pitch: '51 • Rơi dứt khoát',
    path: 'M 10 14 L 90 48',
    demoPy: 'mà', demoHz: '骂', demoMean: 'Mắng',
    desc: 'Khởi đầu ở mức cao nhất (bậc 5) rồi rơi nhanh, mạnh và dứt khoát xuống đáy giọng (bậc 1).'
  },
  {
    id: 0, label: 'Thanh nhẹ', pitch: 'Ngắn & thả lỏng',
    path: 'M 44 30 A 5 5 0 1 1 54 30 A 5 5 0 1 1 44 30',
    demoPy: 'ma', demoHz: '吗', demoMean: 'Trợ từ nghi vấn',
    desc: 'Không có đường cao độ cố định; phát âm thật ngắn, nhẹ, thả lỏng lực hơi, độ cao nương theo âm đứng trước.'
  }
];

const INITIAL_GROUPS = [
  { name: 'Hai môi / môi răng', icon: 'face', items: ['b', 'p', 'm', 'f'], basic: true },
  { name: 'Đầu lưỡi giữa', icon: 'dentistry', items: ['d', 't', 'n', 'l'], basic: true },
  { name: 'Gốc lưỡi', icon: 'record_voice_over', items: ['g', 'k', 'h'], basic: true },
  { name: 'Mặt lưỡi', icon: 'mood', items: ['j', 'q', 'x'], basic: false },
  { name: 'Đầu lưỡi trước (thẳng)', icon: 'horizontal_rule', items: ['z', 'c', 's'], basic: false },
  { name: 'Đầu lưỡi sau (uốn)', icon: 'u_turn_left', items: ['zh', 'ch', 'sh', 'r'], basic: false },
  { name: 'Y, W (thay i, u, ü đầu âm) & Ø', icon: 'waves', items: ['y', 'w', 'Ø'], basic: false }
];

const ASPIRATED_SET = new Set(['p', 't', 'k', 'q', 'c', 'ch']);

const FINAL_GROUPS = [
  { name: '6 Vận mẫu đơn', items: ['a', 'o', 'e', 'i', 'u', 'ü'], basic: true },
  { name: '13 Vận mẫu kép', items: ['ai', 'ei', 'ao', 'ou', 'ia', 'ie', 'ua', 'uo', 'üe', 'iao', 'iu', 'uai', 'ui'], basic: false },
  { name: '16 Vận mẫu mũi (-n / -ng)', items: ['an', 'en', 'in', 'ün', 'ian', 'uan', 'üan', 'un', 'ang', 'eng', 'ing', 'ong', 'iang', 'uang', 'ueng', 'iong'], basic: false },
  { name: '1 Đặc biệt', items: ['er'], basic: false }
];

const FINAL_DISPLAY_LABEL = { 'iu': 'iu(iou)', 'ui': 'ui(uei)', 'un': 'un(uen)' };

// Ma trận tổ hợp Thanh mẫu + Vận mẫu chuẩn phổ thông
const VALID_COMBINATIONS = {
  'b':  { 'a':'ba','o':'bo','ai':'bai','ei':'bei','ao':'bao','an':'ban','en':'ben','ang':'bang','eng':'beng','i':'bi','iao':'biao','ie':'bie','ian':'bian','in':'bin','ing':'bing','u':'bu' },
  'p':  { 'a':'pa','o':'po','ai':'pai','ei':'pei','ao':'pao','ou':'pou','an':'pan','en':'pen','ang':'pang','eng':'peng','i':'pi','iao':'piao','ie':'pie','ian':'pian','in':'pin','ing':'ping','u':'pu' },
  'm':  { 'a':'ma','o':'mo','e':'me','ai':'mai','ei':'mei','ao':'mao','ou':'mou','an':'man','en':'men','ang':'mang','eng':'meng','i':'mi','iao':'miao','ie':'mie','iu':'miu','ian':'mian','in':'min','ing':'ming','u':'mu' },
  'f':  { 'a':'fa','o':'fo','ei':'fei','ou':'fou','an':'fan','en':'fen','ang':'fang','eng':'feng','u':'fu' },
  'd':  { 'a':'da','e':'de','ai':'dai','ei':'dei','ao':'dao','ou':'dou','an':'dan','en':'den','ang':'dang','eng':'deng','ong':'dong','i':'di','ia':'dia','iao':'diao','ie':'die','iu':'diu','ian':'dian','ing':'ding','u':'du','uo':'duo','ui':'dui','uan':'duan','un':'dun' },
  't':  { 'a':'ta','e':'te','ai':'tai','ao':'tao','ou':'tou','an':'tan','ang':'tang','eng':'teng','ong':'tong','i':'ti','iao':'tiao','ie':'tie','ian':'tian','ing':'ting','u':'tu','uo':'tuo','ui':'tui','uan':'tuan','un':'tun' },
  'n':  { 'a':'na','e':'ne','ai':'nai','ei':'nei','ao':'nao','ou':'nou','an':'nan','en':'nen','ang':'nang','eng':'neng','ong':'nong','i':'ni','iao':'niao','ie':'nie','iu':'niu','ian':'nian','in':'nin','iang':'niang','ing':'ning','u':'nu','uo':'nuo','uan':'nuan','ü':'nü','üe':'nüe' },
  'l':  { 'a':'la','e':'le','ai':'lai','ei':'lei','ao':'lao','ou':'lou','an':'lan','ang':'lang','eng':'leng','ong':'long','i':'li','ia':'lia','iao':'liao','ie':'lie','iu':'liu','ian':'lian','in':'lin','iang':'liang','ing':'ling','u':'lu','uo':'luo','uan':'luan','un':'lun','ü':'lü','üe':'lüe' },
  'g':  { 'a':'ga','e':'ge','ai':'gai','ei':'gei','ao':'gao','ou':'gou','an':'gan','en':'gen','ang':'gang','eng':'geng','ong':'gong','u':'gu','ua':'gua','uo':'guo','uai':'guai','ui':'gui','uan':'guan','un':'gun','uang':'guang' },
  'k':  { 'a':'ka','e':'ke','ai':'kai','ei':'kei','ao':'kao','ou':'kou','an':'kan','en':'ken','ang':'kang','eng':'keng','ong':'kong','u':'ku','ua':'kua','uo':'kuo','uai':'kuai','ui':'kui','uan':'kuan','un':'kun','uang':'kuang' },
  'h':  { 'a':'ha','e':'he','ai':'hai','ei':'hei','ao':'hao','ou':'hou','an':'han','en':'hen','ang':'hang','eng':'heng','ong':'hong','u':'hu','ua':'hua','uo':'huo','uai':'huai','ui':'hui','uan':'huan','un':'hun','uang':'huang' },
  'j':  { 'i':'ji','ia':'jia','iao':'jiao','ie':'jie','iu':'jiu','ian':'jian','in':'jin','iang':'jiang','ing':'jing','iong':'jiong','ü':'ju','üe':'jue','üan':'juan','ün':'jun' },
  'q':  { 'i':'qi','ia':'qia','iao':'qiao','ie':'qie','iu':'qiu','ian':'qian','in':'qin','iang':'qiang','ing':'qing','iong':'qiong','ü':'qu','üe':'que','üan':'quan','ün':'qun' },
  'x':  { 'i':'xi','ia':'xia','iao':'xiao','ie':'xie','iu':'xiu','ian':'xian','in':'xin','iang':'xiang','ing':'xing','iong':'xiong','ü':'xu','üe':'xue','üan':'xuan','ün':'xun' },
  'z':  { 'a':'za','e':'ze','i':'zi','ai':'zai','ei':'zei','ao':'zao','ou':'zou','an':'zan','en':'zen','ang':'zang','eng':'zeng','ong':'zong','u':'zu','uo':'zuo','ui':'zui','uan':'zuan','un':'zun' },
  'c':  { 'a':'ca','e':'ce','i':'ci','ai':'cai','ao':'cao','ou':'cou','an':'can','en':'cen','ang':'cang','eng':'ceng','ong':'cong','u':'cu','uo':'cuo','ui':'cui','uan':'cuan','un':'cun' },
  's':  { 'a':'sa','e':'se','i':'si','ai':'sai','ao':'sao','ou':'sou','an':'san','en':'sen','ang':'sang','eng':'seng','ong':'song','u':'su','uo':'suo','ui':'sui','uan':'suan','un':'sun' },
  'zh': { 'a':'zha','e':'zhe','i':'zhi','ai':'zhai','ao':'zhao','ou':'zhou','an':'zhan','en':'zhen','ang':'zhang','eng':'zheng','ong':'zhong','u':'zhu','ua':'zhua','uo':'zhuo','uai':'zhuai','ui':'zhui','uan':'zhuan','un':'zhun','uang':'zhuang' },
  'ch': { 'a':'cha','e':'che','i':'chi','ai':'chai','ao':'chao','ou':'chou','an':'chan','en':'chen','ang':'chang','eng':'cheng','ong':'chong','u':'chu','ua':'chua','uo':'chuo','uai':'chuai','ui':'chui','uan':'chuan','un':'chun','uang':'chuang' },
  'sh': { 'a':'sha','e':'she','i':'shi','ai':'shai','ei':'shei','ao':'shao','ou':'shou','an':'shan','en':'shen','ang':'shang','eng':'sheng','u':'shu','ua':'shua','uo':'shuo','uai':'shuai','ui':'shui','uan':'shuan','un':'shun','uang':'shuang' },
  'r':  { 'e':'re','i':'ri','ao':'rao','ou':'rou','an':'ran','en':'ren','ang':'rang','eng':'reng','ong':'rong','u':'ru','uo':'ruo','ui':'rui','uan':'ruan','un':'run' },
  'y':  { 'a':'ya','e':'ye','i':'yi','ao':'yao','ou':'you','an':'yan','in':'yin','ang':'yang','ing':'ying','ong':'yong','ü':'yu','üe':'yue','üan':'yuan','ün':'yun' },
  'w':  { 'a':'wa','o':'wo','u':'wu','ai':'wai','ei':'wei','an':'wan','en':'wen','ang':'wang','ueng':'weng' },
  'Ø':  { 'a':'a','o':'o','e':'e','ai':'ai','ei':'ei','ao':'ao','ou':'ou','an':'an','en':'en','ang':'ang','eng':'eng','er':'er' }
};

// Dữ liệu Bước 3 (Tab Bắt Đầu): 6 Vận mẫu đơn nền tảng (dùng chữ Hán đơn âm 100% chuẩn TTS)
const BEGINNER_SIMPLE_FINALS = [
  { fin: 'a', ipa: '[a]', py: 'ā', hz: '啊', lips: 'Mở rộng tự nhiên, không tròn môi', tongue: 'Hạ thấp phẳng ở đáy khoang miệng', tip: 'Mở hàm rõ ràng để âm thanh vang và sáng.' },
  { fin: 'o', ipa: '[ɔ]', py: 'ō', hz: '噢', lips: 'Chu tròn vừa phải, hơi nhô ra trước', tongue: 'Lùi về phía sau, nâng mức trung bình', tip: 'Giữ môi tròn đều trong suốt lúc phát âm.' },
  { fin: 'e', ipa: '[ɤ]', py: 'ē', hz: '婀', lips: 'Kéo nhẹ hai khóe môi dẹt sang ngang', tongue: 'Lùi sâu phía sau, nâng mức trung-cao', tip: 'Khác với "o": giữ nguyên lưỡi phía sau nhưng làm dẹt môi.' },
  { fin: 'i', ipa: '[i]', py: 'yī', hz: '一', lips: 'Dẹt ngang như đang mỉm cười nhẹ', tongue: 'Mặt lưỡi đẩy cao về phía trước sát ngạc cứng', tip: 'Khi đứng đầu âm tiết được viết thành "yi".' },
  { fin: 'u', ipa: '[u]', py: 'wū', hz: '屋', lips: 'Chu tròn nhỏ nhất, nhô rõ về phía trước', tongue: 'Gốc lưỡi rút sâu về sau và nâng cao', tip: 'Khi đứng đầu âm tiết được viết thành "wu".' },
  { fin: 'ü', ipa: '[y]', py: 'yū', hz: '淤', lips: 'Chu tròn nhỏ giống "u"', tongue: 'Đặt cao phía trước giống hệt "i"', tip: 'Phát âm "i" rồi giữ yên lưỡi, từ từ chu tròn hai môi lại.' }
];

// Dữ liệu Bước 4 (Tab Bắt Đầu): Lộ trình 6 nhóm Thanh mẫu theo cơ quan phát âm
const BEGINNER_INITIAL_ROADMAP = [
  { step: 'Nhóm 1', level: 'Cơ bản', title: 'Âm hai môi & môi răng', items: ['b', 'p', 'm', 'f'], cue: 'Khép môi hoặc răng trên chạm môi dưới. Chú ý cặp b (không bật hơi) vs p (bật hơi mạnh).', demoHz: '八', startInit: 'b', startFin: 'a' },
  { step: 'Nhóm 2', level: 'Cơ bản', title: 'Âm đầu lưỡi giữa', items: ['d', 't', 'n', 'l'], cue: 'Đầu lưỡi chạm gờ lợi sau răng trên. Phân biệt d (không bật) vs t (bật hơi mạnh).', demoHz: '大', startInit: 'd', startFin: 'a' },
  { step: 'Nhóm 3', level: 'Cơ bản', title: 'Âm gốc lưỡi', items: ['g', 'k', 'h'], cue: 'Gốc lưỡi nâng chạm hoặc lại gần ngạc mềm. Phân biệt g (tắc), k (tắc bật hơi) và h (xát).', demoHz: '哥', startInit: 'g', startFin: 'e' },
  { step: 'Nhóm 4', level: 'Trung cấp', title: 'Âm mặt lưỡi', items: ['j', 'q', 'x'], cue: 'Đầu lưỡi hạ sau răng dưới, mặt lưỡi ép ngạc cứng, khóe môi kéo ngang. Đi với ü bỏ 2 chấm.', demoHz: '鸡', startInit: 'j', startFin: 'i' },
  { step: 'Nhóm 5', level: 'Trung cấp', title: 'Âm đầu lưỡi trước (thẳng)', items: ['z', 'c', 's'], cue: 'Duỗi thẳng đầu lưỡi áp sát mặt sau răng trên. Cặp z (không bật) vs c (bật hơi mạnh).', demoHz: '资', startInit: 'z', startFin: 'i' },
  { step: 'Nhóm 6', level: 'Nâng cao', title: 'Âm đầu lưỡi sau (uốn)', items: ['zh', 'ch', 'sh', 'r'], cue: 'Cuộn đầu lưỡi lên hướng ngạc cứng. Riêng "r" là âm xát uốn lưỡi hữu thanh (rung cổ họng).', demoHz: '知', startInit: 'zh', startFin: 'i' }
];

// =========================================================================
// KHẨU HÌNH VẬT LÝ CHUẨN CHO THANH MẪU
// =========================================================================
const INITIAL_ARTICULATION = {
  'b':  { ipa: '[p]', place: 'Hai môi khép kín', air: 'Tắc không bật hơi', voice: 'Vô thanh', guide: 'Khép chặt hai môi để chặn hơi, sau đó mở môi đột ngột cho luồng khí thoát ra nhẹ nhàng.', check: 'Đặt tay lên cổ họng: dây thanh KHÔNG rung trước khi vào nguyên âm; tờ giấy trước miệng đứng yên.' },
  'p':  { ipa: '[pʰ]', place: 'Hai môi khép kín', air: 'Tắc bật hơi mạnh 💨', voice: 'Vô thanh', guide: 'Khẩu hình giống hệt "b", nhưng nén áp suất khí phía sau môi rồi bật ra một luồng gió mạnh.', check: 'Đặt tờ giấy mỏng cách miệng 5cm: tờ giấy phải bật bay rõ rệt khi phát âm.' },
  'm':  { ipa: '[m]', place: 'Hai môi khép kín', air: 'Thoát qua mũi', voice: 'Hữu thanh', guide: 'Khép nhẹ hai môi, hạ ngạc mềm để luồng hơi đi hoàn toàn qua khoang mũi rồi mở môi vào nguyên âm.', check: 'Đặt tay lên sống mũi và cổ họng: cảm nhận rõ độ rung đều.' },
  'f':  { ipa: '[f]', place: 'Răng trên + môi dưới', air: 'Xát liên tục', voice: 'Vô thanh', guide: 'Đặt cạnh răng cửa trên chạm nhẹ vào phần trong môi dưới, đẩy luồng hơi ma sát đều qua khe hẹp.', check: 'Đặt tay trước miệng thấy hơi ấm thoát liên tục; cổ họng không rung.' },
  'd':  { ipa: '[t]', place: 'Đầu lưỡi + lợi trên', air: 'Tắc không bật hơi', voice: 'Vô thanh', guide: 'Nâng đầu lưỡi áp sát vào phần lợi ngay sau răng cửa trên chặn hơi, rồi hạ nhanh đầu lưỡi không đẩy gió mạnh.', check: 'Đặt tay lên cổ họng: KHÔNG rung ở phần phụ âm đầu; tờ giấy trước miệng không bay.' },
  't':  { ipa: '[tʰ]', place: 'Đầu lưỡi + lợi trên', air: 'Tắc bật hơi mạnh 💨', voice: 'Vô thanh', guide: 'Đặt đầu lưỡi đúng vị trí của "d", nén hơi lại rồi bật luồng gió sắc, mạnh qua đầu lưỡi.', check: 'Tờ giấy cách miệng 5cm bật mạnh theo luồng hơi thoát ra.' },
  'n':  { ipa: '[n]', place: 'Đầu lưỡi + lợi trên', air: 'Thoát qua mũi', voice: 'Hữu thanh', guide: 'Đầu lưỡi áp kín vào lợi trên chặn lối ra đường miệng, đẩy luồng hơi rung vang qua khoang mũi.', check: 'Chạm nhẹ cánh mũi thấy rung rõ ràng trước khi mở lưỡi.' },
  'l':  { ipa: '[l]', place: 'Đầu lưỡi + lợi trên', air: 'Thoát hai bên lưỡi', voice: 'Hữu thanh', guide: 'Đầu lưỡi chạm lợi trên nhưng thả lỏng hai rìa lưỡi để luồng hơi hữu thanh thoát ra hai bên má.', check: 'Khoang mũi không rung (khác với "n"), dây thanh ở cổ rung rõ.' },
  'g':  { ipa: '[k]', place: 'Gốc lưỡi + ngạc mềm', air: 'Tắc không bật hơi', voice: 'Vô thanh', guide: 'Nâng phần gốc lưỡi phía sau chạm kín vào vòm mềm (ngạc mềm) để chặn hơi, sau đó hạ nhanh không bật gió.', check: 'Dây thanh KHÔNG rung khi bắt đầu; tờ giấy trước miệng đứng yên.' },
  'k':  { ipa: '[kʰ]', place: 'Gốc lưỡi + ngạc mềm', air: 'Tắc bật hơi mạnh 💨', voice: 'Vô thanh', guide: 'Khẩu hình tắc kín ở gốc lưỡi giống "g", nén áp suất rồi bật tung luồng gió mạnh dứt khoát từ phía sau.', check: 'Đây là âm TẮC bật hơi (chặn kín rồi bật), KHÔNG phải âm xát liên tục. Tờ giấy phải bay mạnh.' },
  'h':  { ipa: '[x]', place: 'Gốc lưỡi gần ngạc mềm', air: 'Xát gốc lưỡi', voice: 'Vô thanh', guide: 'Nâng gốc lưỡi lại gần ngạc mềm (chừa khe hẹp, không chặn kín) rồi đẩy hơi ma sát qua khe hẹp đó.', check: 'Cảm nhận rõ tiếng ma sát ở phần sau khoang miệng (khác với hơi thở mở hoàn toàn ở họng).' },
  'j':  { ipa: '[tɕ]', place: 'Mặt lưỡi + ngạc cứng', air: 'Tắc xát không bật hơi', voice: 'Vô thanh', guide: 'Hạ đầu lưỡi tì sau chân răng dưới, nâng mặt lưỡi trước ép sát ngạc cứng, kéo nhẹ hai khóe môi sang ngang rồi mở khe hẹp.', check: 'Đầu lưỡi TUYỆT ĐỐI không chạm răng trên hay uốn lên; không có luồng gió mạnh.' },
  'q':  { ipa: '[tɕʰ]', place: 'Mặt lưỡi + ngạc cứng', air: 'Tắc xát bật hơi mạnh 💨', voice: 'Vô thanh', guide: 'Giữ nguyên khẩu hình mặt lưỡi và khóe môi của "j", nén hơi rồi bật luồng gió xì mạnh qua khe mặt lưỡi.', check: 'Đầu lưỡi vẫn nằm sau răng dưới; tờ giấy trước miệng rung/bay rõ.' },
  'x':  { ipa: '[ɕ]', place: 'Mặt lưỡi gần ngạc cứng', air: 'Xát mặt lưỡi', voice: 'Vô thanh', guide: 'Đầu lưỡi đặt sau răng dưới, nâng mặt lưỡi gần sát ngạc cứng (không chạm kín), đẩy luồng hơi xì mảnh và đều.', check: 'Luồng hơi xì ra đều, êm và liên tục (không có tiếng nổ tắc lúc bắt đầu).' },
  'z':  { ipa: '[ts]', place: 'Đầu lưỡi thẳng + răng trên', air: 'Tắc xát không bật hơi', voice: 'Vô thanh', guide: 'Duỗi thẳng đầu lưỡi áp sát mặt sau răng cửa trên, rồi hạ nhẹ tạo khe hẹp cho hơi thoát ra ngắn gọn, không bật mạnh.', check: 'Hai hàm răng khép gần nhau, đầu lưỡi giữ phẳng hoàn toàn; tờ giấy không bay.' },
  'c':  { ipa: '[tsʰ]', place: 'Đầu lưỡi thẳng + răng trên', air: 'Tắc xát bật hơi mạnh 💨', voice: 'Vô thanh', guide: 'Khẩu hình đầu lưỡi thẳng giống hệt "z", nhưng nén khí rồi đẩy luồng gió xì bật thật mạnh qua kẽ răng.', check: 'Giữ đầu lưỡi thẳng không uốn cong; tờ giấy trước miệng bật mạnh.' },
  's':  { ipa: '[s]', place: 'Đầu lưỡi thẳng gần răng trên', air: 'Xát đầu lưỡi trước', voice: 'Vô thanh', guide: 'Đầu lưỡi duỗi thẳng gần sát mặt sau răng trên (không chạm kín), đẩy luồng hơi xì sắc, gọn qua kẽ răng.', check: 'Âm xì đều ngay từ đầu, không có đoạn chặn tắc.' },
  'zh': { ipa: '[ʈʂ]', place: 'Đầu lưỡi uốn + ngạc cứng', air: 'Tắc xát không bật hơi', voice: 'Vô thanh', guide: 'Uốn cong đầu lưỡi lên chạm phần trước ngạc cứng (phía sau gờ lợi trên), rồi mở khe hẹp thả hơi nhẹ, không bật mạnh.', check: 'Cảm nhận rõ mặt dưới đầu lưỡi đang hướng về phía trước; tờ giấy không bay.' },
  'ch': { ipa: '[ʈʂʰ]', place: 'Đầu lưỡi uốn + ngạc cứng', air: 'Tắc xát bật hơi mạnh 💨', voice: 'Vô thanh', guide: 'Giữ nguyên tư thế uốn lưỡi của "zh", nén khí rồi bật luồng gió mạnh và trầm qua khe lưỡi uốn.', check: 'Đầu lưỡi cong rõ lên ngạc cứng; tờ giấy trước miệng bay rõ rệt.' },
  'sh': { ipa: '[ʂ]', place: 'Đầu lưỡi uốn gần ngạc cứng', air: 'Xát uốn lưỡi', voice: 'Vô thanh', guide: 'Uốn cong đầu lưỡi lên gần sát ngạc cứng (chừa khe hẹp), đẩy hơi xì trầm và liên tục.', check: 'Đặt tay lên cổ họng: dây thanh KHÔNG rung.' },
  'r':  { ipa: '[ʐ]', place: 'Đầu lưỡi uốn gần ngạc cứng', air: 'Xát uốn lưỡi', voice: 'Hữu thanh', guide: 'Đặt lưỡi giống hệt "sh" (uốn cong gần ngạc cứng) và cho dây thanh rung lên; giữ đầu lưỡi ổn định.', check: 'Đặt tay lên cổ họng thấy RUNG rõ; tuyệt đối KHÔNG rung bật đầu lưỡi liên tục.' },
  'y':  { ipa: '[j] / [ɥ]', place: 'Mặt lưỡi nâng cao', air: 'Bán nguyên âm', voice: 'Hữu thanh', guide: 'Ký hiệu mở đầu âm tiết thay cho [i] (môi dẹt) hoặc [y] (môi tròn trong yu, yue, yuan, yun).', check: 'Chú ý: yu, yue, yuan, yun luôn giữ môi chu tròn từ lúc bắt đầu.' },
  'w':  { ipa: '[w]', place: 'Hai môi chu tròn', air: 'Bán nguyên âm', voice: 'Hữu thanh', guide: 'Chu tròn hai môi như bắt đầu âm [u] rồi lướt mượt sang nguyên âm kế tiếp.', check: 'Chỉ dùng hai môi chu tròn, KHÔNG để răng trên chạm môi dưới.' },
  'Ø':  { ipa: '—', place: 'Không có phụ âm đầu', air: 'Mở trực tiếp', voice: 'Hữu thanh', guide: 'Phát âm trực tiếp từ khẩu hình của vận mẫu, không thêm phụ âm đệm phía trước.', check: 'Bắt đầu âm thanh dứt khoát và gọn gàng.' }
};

// =========================================================================
// KHẨU HÌNH VẬT LÝ CHUẨN CHO VẬN MẪU
// =========================================================================
const FINAL_ARTICULATION = {
  'a':    { ipa: '[a]', guide: 'Mở miệng rộng tự nhiên, lưỡi đặt thấp ở đáy khoang miệng, hai môi thả lỏng không chu tròn.' },
  'o':    { ipa: '[ɔ] / [uɔ]', guide: 'Chu tròn hai môi, lưỡi lùi sau. Lưu ý: sau b, p, m, f môi chu tròn khép nhỏ trước để tạo âm lướt nhẹ [u] rồi mở sang [ɔ].' },
  'e':    { ipa: '[ɤ]', guide: 'Giữ lưỡi lùi sau nâng trung-cao, nhưng kéo hai khóe môi dẹt sang hai bên (KHÔNG tròn môi). Khác với "e" trong ie/üe là âm mở trước [ɛ].' },
  'i':    { ipa: '[i] / [ɿ] / [ʅ]', guide: 'Thông thường là [i] (môi dẹt, mặt lưỡi nâng cao). Đặc biệt: sau z/c/s giữ nguyên lưỡi thẳng [ɿ]; sau zh/ch/sh/r giữ nguyên lưỡi uốn [ʅ] và cho dây thanh rung.' },
  'u':    { ipa: '[u]', guide: 'Chu tròn môi nhỏ nhất, nhô nhẹ về trước, gốc lưỡi lùi sâu và nâng cao.' },
  'ü':    { ipa: '[y]', guide: 'Đặt lưỡi ở vị trí [i] (cao phía trước), giữ nguyên lưỡi rồi chu tròn hai môi nhỏ lại như [u]. Sau j/q/x/y viết bỏ 2 chấm nhưng vẫn giữ môi tròn.' },
  'ai':   { ipa: '[aɪ]', guide: 'Mở miệng rõ ở [a] phía trước rồi nâng nhẹ mặt lưỡi lướt mượt về phía [ɪ], không ngắt thành hai âm.' },
  'ei':   { ipa: '[eɪ]', guide: 'Bắt đầu ở nguyên âm trước nửa khép [e] (môi hơi dẹt) rồi nâng nhẹ lưỡi lướt sang [ɪ].' },
  'ao':   { ipa: '[ɑʊ]', guide: 'Mở rộng với [ɑ] phía sau rồi thu dần hai môi chu tròn về phía [ʊ].' },
  'ou':   { ipa: '[oʊ]', guide: 'Bắt đầu với môi tròn vừa [o] rồi tiếp tục khép tròn nhỏ hơn về phía [ʊ].' },
  'ia':   { ipa: '[ja]', guide: 'Khởi đầu nhanh từ [i] (môi dẹt, lưỡi cao trước) rồi mở rộng hàm ngay sang [a].' },
  'ie':   { ipa: '[jɛ]', guide: 'Lướt nhanh từ vị trí [i] sang nguyên âm mở nửa trước [ɛ] (hạ nhẹ hàm dưới, môi mở vừa, lưỡi vẫn ở phía trước).' },
  'ua':   { ipa: '[wa]', guide: 'Chu tròn môi [u] rất ngắn rồi mở rộng hàm nhanh sang [a].' },
  'uo':   { ipa: '[wɔ]', guide: 'Chu tròn môi nhỏ [u] rồi mở tròn rộng hơn sang [ɔ], giữ lưỡi ở phía sau.' },
  'üe':   { ipa: '[ɥɛ]', guide: 'Bắt đầu với môi tròn lưỡi trước [y], rồi mở môi dẹt nhẹ sang nguyên âm trước [ɛ].' },
  'iao':  { ipa: '[jɑʊ]', guide: 'Lướt liền mạch 3 vị trí: nhanh ở [i], mở rõ ở giữa [ɑ] rồi khép tròn môi ở [ʊ].' },
  'iu':   { ipa: '[jou]', guide: 'Dạng viết rút gọn của "iou": lướt từ [i] qua âm chuyển [o] nhẹ sang [u] tròn môi. Dấu thanh luôn đặt trên "u".' },
  'uai':  { ipa: '[waɪ]', guide: 'Chu tròn môi nhanh [u], mở rõ ở giữa [a] rồi nâng lưỡi lướt sang [ɪ].' },
  'ui':   { ipa: '[wei]', guide: 'Dạng viết rút gọn của "uei": lướt từ [u] tròn môi qua âm chuyển [e] nhẹ sang [i] dẹt môi. Dấu thanh luôn đặt trên "i".' },
  'an':   { ipa: '[an]', guide: 'Mở miệng rõ với [a] phía trước, sau đó nâng ĐẦU LƯỠI chạm lợi trên để kết thúc luồng hơi qua mũi trước [-n].' },
  'en':   { ipa: '[ən]', guide: 'Nguyên âm giữa thư giãn [ə], sau đó nâng ĐẦU LƯỠI chạm lợi trên để đóng âm bằng mũi trước [-n].' },
  'in':   { ipa: '[in]', guide: 'Giữ lưỡi cao phía trước [i] rồi nâng ĐẦU LƯỠI chạm lợi trên để đóng gọn bằng mũi trước [-n].' },
  'ün':   { ipa: '[yn]', guide: 'Giữ môi tròn lưỡi trước [y] rồi nâng đầu lưỡi chạm lợi trên kết thúc bằng mũi trước [-n].' },
  'ian':  { ipa: '[jɛn]', guide: 'Lướt từ [i] sang nguyên âm mở nửa trước [ɛ] (KHÔNG hạ hàm mở to thành [a]), rồi nâng đầu lưỡi chạm lợi trên đóng bằng [-n].' },
  'uan':  { ipa: '[wan]', guide: 'Bắt đầu tròn môi ngắn [u], mở sang [a] rồi nâng ĐẦU LƯỠI chạm lợi trên đóng bằng [-n].' },
  'üan':  { ipa: '[ɥɛn]', guide: 'Bắt đầu tròn môi [y], lướt sang nguyên âm mở nửa trước [ɛ] (không mở to thành [a]), rồi kết thúc đầu lưỡi chạm lợi trên [-n].' },
  'un':   { ipa: '[wən]', guide: 'Dạng viết rút gọn của "uen": bắt đầu tròn môi [u], lướt qua nguyên âm giữa thư giãn [ə] rồi nâng đầu lưỡi chạm lợi trên kết thúc bằng [-n].' },
  'ang':  { ipa: '[ɑŋ]', guide: 'Mở rộng họng với [ɑ] phía sau, hạ đầu lưỡi và nâng GỐC LƯỠI chạm ngạc mềm để âm vang sâu ở mũi sau [-ŋ].' },
  'eng':  { ipa: '[əŋ]', guide: 'Nguyên âm giữa thư giãn [ə], hạ đầu lưỡi và nâng GỐC LƯỠI chạm ngạc mềm để cộng hưởng ở mũi sau [-ŋ].' },
  'ing':  { ipa: '[iŋ]', guide: 'Bắt đầu bằng [i] cao trước, sau đó hạ đầu lưỡi và nâng GỐC LƯỠI chạm ngạc mềm để âm vang mũi sau [-ŋ].' },
  'ong':  { ipa: '[ʊŋ]', guide: 'Giữ môi chu tròn ngay từ đầu [ʊ] và nâng gốc lưỡi chạm ngạc mềm kết thúc vang ở mũi sau [-ŋ].' },
  'iang': { ipa: '[jɑŋ]', guide: 'Lướt nhanh từ [i] sang [ɑ] mở sâu phía sau, rồi nâng gốc lưỡi đóng vang ở mũi sau [-ŋ].' },
  'uang': { ipa: '[wɑŋ]', guide: 'Bắt đầu tròn môi [u], mở rộng sang [ɑ] phía sau rồi nâng gốc lưỡi kết thúc vang ở mũi sau [-ŋ].' },
  'ueng': { ipa: '[wəŋ]', guide: 'Chỉ dùng trong âm tiết "weng": chu tròn môi [u] lướt sang [ə] rồi vang mũi sau [-ŋ].' },
  'iong': { ipa: '[jʊŋ]', guide: 'Lướt từ mặt lưỡi cao [i] sang môi tròn [ʊ] rồi nâng gốc lưỡi cộng hưởng mũi sau [-ŋ].' },
  'er':   { ipa: '[ɚ]', guide: 'Phát âm nguyên âm giữa [ə] đồng thời cuộn đầu lưỡi lên hướng về phía ngạc cứng trong suốt âm tiết.' }
};

// =========================================================================
// 16 ÂM TIẾT ĐỌC THẲNG (整体认读音节)
// =========================================================================
const WHOLE_SYLLABLES = [
  { py: 'zhī', hz: '知', note: 'Lưỡi uốn [ʈʂʅ]' }, { py: 'chī', hz: '吃', note: 'Uốn + bật hơi' },
  { py: 'shī', hz: '师', note: 'Xát uốn [ʂʅ]' },   { py: 'rì',  hz: '日', note: 'Uốn, hữu thanh' },
  { py: 'zī',  hz: '资', note: 'Lưỡi thẳng [tsɿ]' },{ py: 'cī',  hz: '疵', note: 'Thẳng + bật hơi' },
  { py: 'sī',  hz: '思', note: 'Xát thẳng [sɿ]' },  { py: 'yī',  hz: '一', note: 'Đọc liền [i]' },
  { py: 'wū',  hz: '屋', note: 'Đọc liền [u]' },    { py: 'yū',  hz: '淤', note: 'Tròn môi [y]' },
  { py: 'yē',  hz: '耶', note: 'Liền khối [jɛ]' },  { py: 'yuē', hz: '约', note: 'Tròn môi [ɥɛ]' },
  { py: 'yuān',hz: '冤', note: 'Liền [ɥɛn]' },      { py: 'yīn', hz: '因', note: 'Mũi trước [in]' },
  { py: 'yūn', hz: '晕', note: 'Tròn môi [yn]' },   { py: 'yīng',hz: '英', note: 'Mũi sau [iŋ]' }
];

// Quy tắc Biến Điệu chuẩn
const TONE_SANDHI_CARDS = [
  {
    title: 'Biến điệu Thanh 3: 3 + 3 → 2 + 3',
    desc: 'Hai thanh 3 đứng liền nhau, thanh 3 thứ nhất đổi cao độ thành thanh 2 (35).',
    examples: [
      { hz: '你好', write: 'nǐ hǎo', read: 'ní hǎo', mean: 'Xin chào' },
      { hz: '我很好', write: 'wǒ hěn hǎo', read: 'wó hén hǎo (2 thanh 3 đầu → thanh 2)', mean: 'Tôi rất khỏe' }
    ]
  },
  {
    title: 'Nửa Thanh 3 (Half 3rd Tone)',
    desc: 'Khi thanh 3 đứng trước thanh 1, 2, 4 hoặc thanh nhẹ: chỉ đọc nửa đi xuống (21), không nâng đuôi lên.',
    examples: [
      { hz: '老师', write: 'lǎoshī', read: 'lǎo(21) + shī', mean: 'Giáo viên' },
      { hz: '很大', write: 'hěn dà', read: 'hěn(21) + dà', mean: 'Rất to' }
    ]
  },
  {
    title: 'Biến điệu của 一 (yī)',
    desc: 'Đứng một mình/đếm số đọc yī; trước thanh 4 → đọc yí; trước thanh 1, 2, 3 → đọc yì.',
    examples: [
      { hz: '一个', write: 'yī gè', read: 'yí gè', mean: 'Một cái (trước thanh 4)' },
      { hz: '一天', write: 'yī tiān', read: 'yì tiān', mean: 'Một ngày (trước thanh 1)' },
      { hz: '一起', write: 'yī qǐ', read: 'yì qǐ', mean: 'Cùng nhau (trước thanh 3)' }
    ]
  },
  {
    title: 'Biến điệu của 不 (bù)',
    desc: 'Mặc định đọc bù (thanh 4). Khi đứng trước một thanh 4 khác → đổi thành bú (thanh 2).',
    examples: [
      { hz: '不是', write: 'bù shì', read: 'bú shì', mean: 'Không phải' },
      { hz: '不对', write: 'bù duì', read: 'bú duì', mean: 'Không đúng' },
      { hz: '不好', write: 'bù hǎo', read: 'bù hǎo (giữ nguyên)', mean: 'Không tốt' }
    ]
  }
];

// =========================================================================
// THẺ SO SÁNH KHẨU HÌNH VẬT LÝ & CẶP ÂM DỄ NHẦM
// =========================================================================
const COMPARE_CARDS = [
  {
    id: 'c-bp', category: 'aspiration', badge: 'Hai môi • Bật hơi', title: 'b [p] vs p [pʰ]',
    pair: [
      { syl: 'bā', hz: '八', mean: 'Số 8', tag: 'Không bật hơi', note: 'Khép môi mở nhẹ, dây thanh không rung, giấy đứng yên.' },
      { syl: 'pā', hz: '趴', mean: 'Nằm sấp', tag: 'Bật hơi mạnh 💨', note: 'Nén khí sau môi rồi bật luồng gió mạnh, giấy bay rõ.' }
    ],
    tip: 'Kiểm tra cổ họng: cả "b" và "p" đều là âm vô thanh (không rung dây thanh trước khi vào nguyên âm).'
  },
  {
    id: 'c-dt', category: 'aspiration', badge: 'Đầu lưỡi • Bật hơi', title: 'd [t] vs t [tʰ]',
    pair: [
      { syl: 'dà', hz: '大', mean: 'To lớn', tag: 'Không bật hơi', note: 'Đầu lưỡi chạm lợi trên thả nhẹ, không đẩy luồng gió mạnh.' },
      { syl: 'tà', hz: '踏', mean: 'Giẫm đạp', tag: 'Bật hơi mạnh 💨', note: 'Cùng vị trí lưỡi nhưng nén hơi rồi bật gió dứt khoát.' }
    ],
    tip: 'Kiểm tra cổ họng: phần phụ âm "d" tuyệt đối không rung dây thanh.'
  },
  {
    id: 'c-gk', category: 'aspiration', badge: 'Gốc lưỡi • Bật hơi', title: 'g [k] vs k [kʰ]',
    pair: [
      { syl: 'gē', hz: '哥', mean: 'Anh trai', tag: 'Không bật hơi', note: 'Gốc lưỡi chặn ngạc mềm rồi mở nhẹ, không rung dây thanh.' },
      { syl: 'kē', hz: '科', mean: 'Khoa học', tag: 'Bật hơi mạnh 💨', note: 'Gốc lưỡi chặn kín rồi bật tung gió mạnh (khác âm xát "h").' }
    ],
    tip: 'Phân biệt 3 âm gốc lưỡi: g (tắc không bật) • k (tắc bật mạnh) • h (chừa khe hẹp đẩy hơi xát liên tục).'
  },
  {
    id: 'c-jq', category: 'aspiration', badge: 'Mặt lưỡi • Bật hơi', title: 'j [tɕ] vs q [tɕʰ]',
    pair: [
      { syl: 'jī', hz: '鸡', mean: 'Con gà', tag: 'Không bật hơi', note: 'Đầu lưỡi sau răng dưới, mặt lưỡi ép ngạc cứng, thả nhẹ.' },
      { syl: 'qī', hz: '七', mean: 'Số 7', tag: 'Bật hơi mạnh 💨', note: 'Khẩu hình mặt lưỡi y hệt j nhưng đẩy gió xì thật mạnh.' }
    ],
    tip: 'Cả j, q, x đều hạ đầu lưỡi sau răng dưới và kéo nhẹ hai khóe môi sang ngang.'
  },
  {
    id: 'c-zzhj', category: 'tongue', badge: 'Vị trí đầu lưỡi', title: 'z [ts] vs zh [ʈʂ] (và c vs ch)',
    pair: [
      { syl: 'zī', hz: '资', mean: 'Tư bản', tag: 'Đầu lưỡi thẳng', note: 'Đầu lưỡi duỗi phẳng chạm sau răng trên, giữ nguyên vị trí lưỡi.' },
      { syl: 'zhī', hz: '知', mean: 'Biết', tag: 'Đầu lưỡi uốn', note: 'Cuộn cong đầu lưỡi lên chạm phần trước ngạc cứng.' }
    ],
    tip: 'Chữ "i" sau z/c/s và zh/ch/sh/r KHÔNG kéo lưỡi về nguyên âm [i] mà giữ nguyên vị trí lưỡi của phụ âm rồi ngân giọng.'
  },
  {
    id: 'c-sshx', category: 'tongue', badge: 'Âm xát • Vị trí lưỡi', title: 's [s] vs sh [ʂ]',
    pair: [
      { syl: 'sì', hz: '四', mean: 'Số 4', tag: 'Đầu lưỡi thẳng', note: 'Đầu lưỡi thẳng gần răng trên, luồng hơi xì sắc và mảnh.' },
      { syl: 'shì', hz: '是', mean: 'Là / Đúng', tag: 'Đầu lưỡi uốn', note: 'Đầu lưỡi uốn cong gần ngạc cứng, luồng hơi xì dày và trầm hơn.' }
    ],
    tip: 'Luyện chuyển đổi nhanh vị trí đầu lưỡi thẳng ↔ cong với cụm: sì shí sì (44).'
  },
  {
    id: 'c-anang', category: 'nasals', badge: 'Mũi trước vs Mũi sau', title: 'an [-n] vs ang [-ŋ] (và en vs eng)',
    pair: [
      { syl: 'fàn', hz: '饭', mean: 'Cơm', tag: 'Mũi trước (-n)', note: 'Kết thúc bằng ĐẦU LƯỠI nâng chạm lợi trên, khoang miệng hẹp.' },
      { syl: 'fàng', hz: '放', mean: 'Đặt, để', tag: 'Mũi sau (-ng)', note: 'Hạ đầu lưỡi, nâng GỐC LƯỠI chạm ngạc mềm, âm vang sâu.' }
    ],
    tip: 'Soi gương khi đọc: âm kết thúc "-n" lưỡi đưa lên trước; âm "-ng" khoang miệng mở sâu phía sau.'
  },
  {
    id: 'c-ian', category: 'traps', badge: 'Độ mở hàm', title: 'ian [jɛn] vs an [an]',
    pair: [
      { syl: 'tiān', hz: '天', mean: 'Trời / Ngày', tag: 'Nguyên âm [ɛ]', note: 'Hàm mở vừa phải ở phía trước [ɛ], không hạ cằm quá rộng.' },
      { syl: 'tān', hz: '摊', mean: 'Quầy hàng', tag: 'Nguyên âm [a]', note: 'Hạ hàm mở rộng miệng hoàn toàn sang [a] rồi đóng [-n].' }
    ],
    tip: 'Mọi vần kết thúc bằng "ian" và "üan" đều dùng nguyên âm mở nửa trước [ɛ], không mở rộng như [a].'
  },
  {
    id: 'c-uu', category: 'traps', badge: 'Vị trí lưỡi', title: 'u [u] vs ü [y]',
    pair: [
      { syl: 'lù', hz: '路', mean: 'Con đường', tag: 'Lưỡi lùi sau [u]', note: 'Môi chu tròn nhỏ, thân lưỡi rút sâu về phía sau.' },
      { syl: 'lǜ', hz: '绿', mean: 'Xanh lá', tag: 'Lưỡi đẩy trước [y]', note: 'Môi chu tròn nhỏ nhưng lưỡi đặt cao phía trước như [i].' }
    ],
    tip: 'Mẹo 3 giây: phát âm [i] kéo dài, giữ yên lưỡi không lùi lại, rồi từ từ chu tròn hai môi → ra ngay [y].'
  },
  {
    id: 'c-or', category: 'traps', badge: 'Khẩu hình đặc biệt', title: 'o sau b/p/m/f & âm xát r [ʐ]',
    pair: [
      { syl: 'bō', hz: '波', mean: 'Sóng', tag: 'Âm lướt tròn môi', note: 'Môi chu tròn khép nhỏ trước [u] rồi mở sang [ɔ].' },
      { syl: 'rén', hz: '人', mean: 'Người', tag: 'Xát uốn hữu thanh', note: 'Uốn lưỡi như "sh" và làm rung cổ họng; KHÔNG rung đầu lưỡi.' }
    ],
    tip: 'Tập r [ʐ]: giữ nguyên lưỡi đang phát âm "sh", đặt tay lên cổ họng và cho dây thanh rung lên.'
  }
];

const PRACTICE_PHRASES = [
  { id: 'phr-1', hz: '你好', py: 'nǐ hǎo (đọc: ní hǎo)', mean: 'Xin chào' },
  { id: 'phr-2', hz: '谢谢你', py: 'xièxie nǐ', mean: 'Cảm ơn bạn' },
  { id: 'phr-3', hz: '不客气', py: 'bú kèqi', mean: 'Đừng khách sáo' },
  { id: 'phr-4', hz: '对不起', py: 'duìbuqǐ', mean: 'Xin lỗi' },
  { id: 'phr-5', hz: '没关系', py: 'méi guānxi', mean: 'Không sao đâu' },
  { id: 'phr-6', hz: '我很好', py: 'wǒ hěn hǎo (đọc: wó hén hǎo)', mean: 'Tôi rất khỏe' }
];

const QUIZ_BANK = {
  tones: [
    [{ py:'mā', hz:'妈' }, { py:'má', hz:'麻' }, { py:'mǎ', hz:'马' }, { py:'mà', hz:'骂' }],
    [{ py:'bā', hz:'八' }, { py:'bá', hz:'拔' }, { py:'bǎ', hz:'把' }, { py:'bà', hz:'爸' }],
    [{ py:'shī', hz:'师' }, { py:'shí', hz:'十' }, { py:'shǐ', hz:'史' }, { py:'shì', hz:'是' }],
    [{ py:'yī', hz:'一' }, { py:'yí', hz:'移' }, { py:'yǐ', hz:'以' }, { py:'yì', hz:'意' }]
  ],
  aspirated: [
    [{ py:'bā', hz:'八' }, { py:'pā', hz:'趴' }, { py:'dā', hz:'搭' }, { py:'tā', hz:'他' }],
    [{ py:'gē', hz:'哥' }, { py:'kē', hz:'科' }, { py:'hē', hz:'喝' }, { py:'dà', hz:'大' }],
    [{ py:'jī', hz:'鸡' }, { py:'qī', hz:'七' }, { py:'xī', hz:'西' }, { py:'zǐ', hz:'紫' }]
  ],
  confused: [
    [{ py:'zī', hz:'资' }, { py:'zhī', hz:'知' }, { py:'cī', hz:'疵' }, { py:'chī', hz:'吃' }],
    [{ py:'sì', hz:'四' }, { py:'shì', hz:'是' }, { py:'xì', hz:'戏' }, { py:'rì', hz:'日' }],
    [{ py:'jū', hz:'居' }, { py:'qū', hz:'区' }, { py:'xū', hz:'需' }, { py:'zhù', hz:'住' }]
  ],
  nasals: [
    [{ py:'fàn', hz:'饭' }, { py:'fàng', hz:'放' }, { py:'fān', hz:'翻' }, { py:'fāng', hz:'方' }],
    [{ py:'yīn', hz:'因' }, { py:'yīng', hz:'英' }, { py:'shān', hz:'山' }, { py:'shāng', hz:'伤' }]
  ]
};

const PINYIN_HANZI_DICT = {
  'b':'玻','p':'坡','m':'摸','f':'佛','d':'得','t':'特','n':'呢','l':'勒',
  'g':'哥','k':'科','h':'喝','j':'基','q':'欺','x':'希',
  'zh':'知','ch':'吃','sh':'诗','r':'日','z':'资','c':'雌','s':'思','y':'衣','w':'屋',
  'ā':'啊','á':'啊','ǎ':'啊','à':'啊','ō':'噢','ó':'哦','ǒ':'哦','ò':'哦','ē':'婀','é':'鹅','ě':'噁','è':'饿',
  'bā':'八','bá':'拔','bǎ':'把','bà':'爸','ba':'吧','bō':'波','bó':'伯','bǒ':'跛','bò':'薄',
  'pā':'趴','pá':'爬','pà':'怕','pō':'坡','pó':'婆','pǒ':'颇','pò':'破',
  'mā':'妈','má':'麻','mǎ':'马','mà':'骂','ma':'吗','mō':'摸','mó':'磨','mǒ':'抹','mò':'墨',
  'fā':'发','fá':'罚','fǎ':'法','fà':'发','fó':'佛','fū':'夫','fú':'福','fǔ':'府','fù':'父',
  'dā':'搭','dá':'达','dǎ':'打','dà':'大','de':'的','dū':'都','dú':'读','dǔ':'堵','dù':'度',
  'tā':'他','tǎ':'塔','tà':'踏','tiān':'天','tián':'田','tiǎn':'舔',
  'nā':'那','ná':'拿','nǎ':'哪','nà':'那','nǐ':'你','ní':'泥','nì':'逆','nǚ':'女',
  'lā':'拉','lá':'啦','lǎ':'喇','là':'辣','lù':'路','lǜ':'绿','lǎo':'老','le':'了',
  'gē':'哥','gé':'格','gě':'葛','gè':'个','gāo':'高','gǎo':'搞','gào':'告',
  'kē':'科','ké':'咳','kě':'可','kè':'客','kāi':'开','kàn':'看','kǒu':'口',
  'hē':'喝','hé':'和','hě':'荷','hè':'贺','hǎo':'好','hào':'浩','hěn':'很',
  'jī':'鸡','jí':'急','jǐ':'几','jì':'记','jū':'居','jú':'局','jǔ':'举','jù':'句',
  'qī':'七','qí':'奇','qǐ':'起','qì':'气','qū':'区','qú':'渠','qǔ':'取','qù':'去',
  'xī':'西','xí':'习','xǐ':'洗','xì':'戏','xū':'需','xú':'徐','xǔ':'许','xù':'续',
  'zī':'资','zǐ':'紫','zì':'字','zǎo':'早','zài':'在','zuò':'做',
  'cī':'疵','cí':'词','cǐ':'此','cì':'次','cài':'菜','cóng':'从','cūn':'村',
  'sī':'思','sǐ':'死','sì':'四','sān':'三','sòng':'送','suàn':'算',
  'zhī':'知','zhí':'直','zhǐ':'纸','zhì':'制','zhōng':'中','zhè':'这','zhù':'住',
  'chī':'吃','chí':'池','chǐ':'尺','chì':'赤','chá':'茶','chē':'车','chū':'出',
  'shī':'师','shí':'十','shǐ':'史','shì':'是','shū':'书','shuǐ':'水','shān':'山','shāng':'伤',
  'rì':'日','rén':'人','rè':'热','rù':'入',
  'yī':'一','yí':'移','yǐ':'以','yì':'意','yū':'淤','yú':'鱼','yǔ':'雨','yù':'玉',
  'yē':'耶','yé':'爷','yě':'也','yè':'夜','yuē':'约','yuè':'月','yuān':'冤','yuán':'元','yuǎn':'远','yuàn':'院',
  'yīn':'因','yín':'银','yǐn':'饮','yìn':'印','yūn':'晕','yún':'云','yǔn':'允','yùn':'运','yīng':'英','yíng':'迎','yǐng':'影','yìng':'硬',
  'wā':'蛙','wá':'娃','wǎ':'瓦','wà':'袜','wō':'窝','wǒ':'我','wò':'握','wū':'屋','wú':'无','wǔ':'五','wù':'物',
  'fān':'翻','fán':'烦','fǎn':'反','fàn':'饭','fāng':'方','fáng':'房','fǎng':'访','fàng':'放',
  'bù':'不','bú':'不','tān':'摊','xiān':'先','ān':'安'
};

// Từ điển Chữ Hán -> Pinyin chuẩn cho chức năng Luyện Tự Do (nhập câu chữ Hán)
const COMMON_HANZI_PINYIN = {
  '你':'nǐ','好':'hǎo','今':'jīn','天':'tiān','气':'qì','真':'zhēn','不':'bù','错':'cuò',
  '是':'shì','吧':'ba','的':'de','假':'jiǎ','我':'wǒ','想':'xiǎng','喝':'hē','一':'yī',
  '杯':'bēi','冰':'bīng','美':'měi','式':'shì','请':'qǐng','问':'wèn','洗':'xǐ','手':'shǒu',
  '间':'jiān','在':'zài','哪':'nǎ','儿':'ér','最':'zuì','近':'jìn','忙':'máng','啥':'shá',
  '呢':'ne','吗':'ma','啊':'a','呀':'ya','啦':'la','了':'le','着':'zhe','过':'guò',
  '们':'men','他':'tā','她':'tā','它':'tā','您':'nín','这':'zhè','那':'nà','谁':'shéi',
  '什':'shén','么':'me','怎':'zěn','样':'yàng','为':'wèi','多':'duō','少':'shǎo','几':'jǐ',
  '个':'gè','岁':'suì','年':'nián','月':'yuè','日':'rì','号':'hào','星':'xīng','期':'qī',
  '点':'diǎn','分':'fēn','现':'xiàn','明':'míng','昨':'zuó','早':'zǎo','上':'shàng','午':'wǔ',
  '下':'xià','晚':'wǎn','饭':'fàn','水':'shuǐ','茶':'chá','咖':'kā','啡':'fēi','牛':'niú',
  '奶':'nǎi','面':'miàn','包':'bāo','米':'mǐ','菜':'cài','肉':'ròu','鱼':'yú','果':'guǒ',
  '苹':'píng','西':'xī','瓜':'guā','钱':'qián','块':'kuài','元':'yuán','买':'mǎi','卖':'mài','贵':'guì',
  '便':'pián','宜':'yi','爱':'ài','喜':'xǐ','欢':'huān','看':'kàn','听':'tīng','说':'shuō',
  '读':'dú','写':'xiě','学':'xué','习':'xí','汉':'hàn','语':'yǔ','中':'zhōng','文':'wén',
  '国':'guó','人':'rén','家':'jiā','爸':'bà','妈':'mā','哥':'gē','姐':'jiě','弟':'dì',
  '妹':'mèi','朋':'péng','友':'yǒu','老':'lǎo','师':'shī','同':'tóng','生':'shēng','医':'yī',
  '院':'yuàn','校':'xiào','店':'diàn','馆':'guǎn','车':'chē','飞':'fēi','机':'jī','站':'zhàn',
  '路':'lù','走':'zǒu','去':'qù','来':'lái','回':'huí','到':'dào','住':'zhù','坐':'zuò',
  '吃':'chī','睡':'shuì','觉':'jiào','工':'gōng','作':'zuò','开':'kāi','关':'guān','给':'gěi',
  '叫':'jiào','名':'míng','字':'zì','认':'rèn','识':'shi','高':'gāo','兴':'xìng','谢':'xiè',
  '客':'kè','对':'duì','起':'qǐ','没':'méi','系':'xì','再':'zài','见':'jiàn','很':'hěn',
  '太':'tài','挺':'tǐng','超':'chāo','都':'dōu','也':'yě','还':'hái','就':'jiù','才':'cái',
  '能':'néng','会':'huì','可':'kě','以':'yǐ','要':'yào','得':'děi','知':'zhī','道':'dào',
  '觉':'jué','得':'de','热':'rè','冷':'lěng','风':'fēng','雨':'yǔ','雪':'xuě','晴':'qíng',
  '大':'dà','小':'xiǎo','长':'cháng','短':'duǎn','新':'xīn','旧':'jiù','快':'kuài','慢':'màn',
  '红':'hóng','白':'bái','黑':'hēi','绿':'lǜ','蓝':'lán','黄':'huáng','一':'yī','二':'èr',
  '三':'sān','四':'sì','五':'wǔ','六':'liù','七':'qī','八':'bā','九':'jiǔ','十':'shí',
  '百':'bǎi','千':'qiān','万':'wàn','零':'líng','两':'liǎng','半':'bàn','些':'xiē',
  '子':'zi','女':'nǚ','男':'nán','孩':'hái','童':'tóng','花':'huā','玩':'wán','事':'shì','边':'biān','话':'huà'
};
COMMON_HANZI_PINYIN['最'] = 'zuì';

/**
 * Tra Pinyin gốc của 1 chữ Hán (phục vụ Luyện Tự Do)
 */
function lookupHanziPinyin(ch) {
  if (COMMON_HANZI_PINYIN[ch]) return COMMON_HANZI_PINYIN[ch];
  if (typeof ensureReverseHanziMap === 'function') ensureReverseHanziMap();
  for (const [py, hz] of Object.entries(PINYIN_HANZI_DICT)) {
    if (hz === ch && py.length > 1) return py;
  }
  const baseList = HANZI_TO_PINYIN[ch];
  if (baseList && baseList.length) {
    const base = baseList[0];
    const row = TONE_HANZI_TABLE[base];
    if (row) {
      const idx = row.indexOf(ch);
      if (idx >= 0) return applyTone(base, idx + 1);
    }
    return base.replace(/v/g, 'ü');
  }
  return '';
}

/**
 * Trả về cấu hình đường nét SVG & màu sắc cho từng thanh điệu (1..4, 0)
 */
function getToneSvgConfig(tone) {
  const t = Number(tone) || 0;
  if (t === 1) return { color: '#0ea5e9', path: 'M 8 18 L 92 18' };
  if (t === 2) return { color: '#10b981', path: 'M 10 26 L 90 12' };
  if (t === 3) return { color: '#f59e0b', path: 'M 10 14 Q 48 32 90 14' };
  if (t === 4) return { color: '#ef4444', path: 'M 10 12 L 90 26' };
  return { color: '#94a3b8', path: 'M 46 19 A 4 4 0 1 1 54 19 A 4 4 0 1 1 46 19' };
}

/**
 * Trả về ghi chú khẩu hình ngắn gọn dưới mỗi thẻ âm tiết trong Luyện Tự Do
 */
function getSyllableMicroCue(spokenPy, tone) {
  const base = stripToneMarks(spokenPy);
  const t = Number(tone) || 0;
  let init = '';
  let fin = base;
  if (['zh', 'ch', 'sh'].includes(base.slice(0, 2))) {
    init = base.slice(0, 2);
    fin = base.slice(2);
  } else if (/^[bpmfdtnlgkhjqxrzcsyw]/.test(base)) {
    init = base[0];
    fin = base.slice(1);
  }

  if (ASPIRATED_SET.has(init)) return 'Bật hơi mạnh ra ngoài';
  if (['j', 'q', 'x'].includes(init)) return 'Mặt lưỡi chạm ngạc cứng';
  if (['zh', 'ch', 'sh', 'r'].includes(init)) return 'Uốn lưỡi lên vòm trên';
  if (['z', 'c', 's'].includes(init)) return 'Đầu lưỡi thẳng sau răng';
  if (t === 3) return 'Trầm thấp dưới cổ';
  if (t === 0) return 'Đọc ngắn, thả lỏng nhẹ';
  if (fin.endsWith('ng')) return 'Vang sâu ở mũi sau (-ng)';
  if (fin.endsWith('n')) return 'Đầu lưỡi chạm lợi (-n)';
  if (fin.includes('v') || (['j', 'q', 'x', 'y'].includes(init) && fin.startsWith('u'))) return 'Chu tròn môi lưỡi trước';
  if (t === 1) return 'Giữ cao và phẳng đều';
  if (t === 2) return 'Kéo giọng đi lên rõ nét';
  if (t === 4) return 'Rơi mạnh dứt khoát';
  return 'Phát âm tròn vành rõ chữ';
}

// Bảng chữ Hán chuẩn (đơn âm, tránh chữ đa âm) theo đúng 4 thanh điệu [Thanh 1, Thanh 2, Thanh 3, Thanh 4]
// Ký tự '-' nghĩa là thanh điệu đó không tồn tại trong tiếng Trung phổ thông
const TONE_HANZI_TABLE = {
  'a':'啊---','o':'噢--哦','e':'婀鹅噁饿','ai':'哀癌矮爱','ei':'诶---','ao':'凹熬袄傲','ou':'欧-偶沤','an':'安-俺暗','en':'恩--摁','ang':'肮昂-盎','eng':'----','er':'-儿耳二',
  'ba':'八拔把爸','bo':'波博跛檗','bai':'掰白百拜','bei':'杯-北倍','bao':'包雹宝报','ban':'班-板半','ben':'奔-本笨','bang':'帮-绑棒','beng':'崩甭-蹦','bi':'逼鼻笔币','biao':'标-表鳔','bie':'憋别瘪-','bian':'边-贬变','bin':'宾--鬓','bing':'冰-饼病','bu':'逋-补步',
  'pa':'趴爬-怕','po':'坡婆叵破','pai':'拍牌-派','pei':'胚赔-配','pao':'抛袍跑炮','pou':'剖---','pan':'攀盘-判','pen':'喷盆--','pang':'乓旁-胖','peng':'烹朋捧碰','pi':'批皮匹屁','piao':'飘瓢瞟票','pie':'氕-苤-','pian':'偏骈-骗','pin':'拼贫品聘','ping':'乒平--','pu':'扑葡普瀑',
  'ma':'妈麻马骂','mo':'摸膜-墨','me':'----','mai':'-埋买卖','mei':'-梅美妹','mao':'猫毛卯帽','mou':'-谋某-','man':'-蛮满慢','men':'-门-焖','mang':'-忙莽-','meng':'-盟猛梦','mi':'眯迷米密','miao':'喵苗秒妙','mie':'咩--灭','miu':'---谬','mian':'-棉免面','min':'-民敏-','ming':'-明茗命','mu':'--母木',
  'fa':'发罚法珐','fo':'-佛--','fei':'飞肥匪费','fou':'--否-','fan':'翻烦反饭','fen':'分坟粉奋','fang':'方房访放','feng':'风逢讽凤','fu':'夫福府父',
  'da':'搭达打大','de':'-德--','dai':'呆-歹代','dei':'--得-','dao':'刀-岛到','dou':'兜-抖豆','dan':'单-胆蛋','den':'---扽','dang':'当-挡荡','deng':'灯-等凳','dong':'东-懂动','di':'低敌底弟','dia':'--嗲-','diao':'雕--掉','die':'爹叠--','diu':'丢---','dian':'颠-点电','ding':'丁-顶定','du':'督读堵度','duo':'多夺朵剁','dui':'堆--对','duan':'端-短段','dun':'吨-盹盾',
  'ta':'他-塔踏','te':'---特','tai':'胎台-太','tao':'涛逃讨套','tou':'偷头-透','tan':'滩谈坦炭','tang':'汤糖躺烫','teng':'-疼--','tong':'通同桶痛','ti':'梯题体替','tiao':'挑条窕跳','tie':'贴-铁-','tian':'天田舔-','ting':'听停挺-','tu':'突图土兔','tuo':'拖驼妥拓','tui':'推颓腿退','tuan':'湍团--','tun':'吞屯--',
  'na':'-拿哪那','ne':'---讷','nai':'--奶耐','nei':'--馁内','nao':'-挠脑闹','nou':'---耨','nan':'-南腩-','nen':'---嫩','nang':'-囊攮-','neng':'-能--','nong':'-农-弄','ni':'妮泥你逆','niao':'--鸟尿','nie':'捏--镊','niu':'妞牛扭-','nian':'蔫年碾念','nin':'-您--','niang':'-娘-酿','ning':'-宁-泞','nu':'-奴努怒','nuo':'-挪-诺','nuan':'--暖-','nv':'--女-','nve':'---虐',
  'la':'拉-喇辣','le':'---乐','lai':'-来-赖','lei':'-雷垒类','lao':'捞劳老涝','lou':'-楼篓漏','lan':'-蓝懒烂','lang':'-狼朗浪','leng':'-棱冷愣','long':'-龙拢-','li':'哩梨李力','lia':'--俩-','liao':'-聊-料','lie':'---列','liu':'溜刘柳六','lian':'-连脸练','lin':'-林凛吝','liang':'-凉两亮','ling':'-零岭令','lu':'撸卢鲁路','luo':'啰罗裸落','luan':'-峦卵乱','lun':'抡轮-论','lv':'-驴旅绿','lve':'---略',
  'ga':'嘎--尬','ge':'哥格葛个','gai':'该-改盖','gei':'--给-','gao':'高-搞告','gou':'沟-狗够','gan':'肝-感赣','gen':'根--亘','gang':'钢-港杠','geng':'耕-梗更','gong':'工-巩共','gu':'姑-古故','gua':'瓜-寡挂','guo':'锅国果过','guai':'乖-拐怪','gui':'归-鬼贵','guan':'关-管贯','gun':'--滚棍','guang':'光-广逛',
  'ka':'咖-卡-','ke':'科咳可客','kai':'开-凯慨','kei':'----','kao':'--考靠','kou':'抠-口扣','kan':'刊-砍看','ken':'--肯-','kang':'康扛-抗','keng':'坑---','kong':'空-孔控','ku':'哭-苦库','kua':'夸-垮跨','kuo':'---阔','kuai':'---快','kui':'亏葵傀愧','kuan':'宽-款-','kun':'昆-捆困','kuang':'框狂-矿',
  'ha':'哈---','he':'喝河-贺','hai':'嗨孩海害','hei':'黑---','hao':'蒿毫好浩','hou':'齁猴吼后','han':'酣寒喊汉','hen':'-痕很恨','hang':'-航--','heng':'哼恒--','hong':'轰红--','hu':'呼湖虎户','hua':'花华-画','huo':'豁活火货','huai':'-怀-坏','hui':'灰回毁会','huan':'欢环缓换','hun':'婚魂-混','huang':'荒黄谎晃',
  'ji':'鸡急几记','jia':'家颊甲价','jiao':'交-脚叫','jie':'街节姐借','jiu':'究-九就','jian':'尖-简见','jin':'金-紧进','jiang':'江-讲酱','jing':'京-井静','jiong':'--窘-','ju':'居局举句','jue':'撅绝--','juan':'捐-卷倦','jun':'军--俊',
  'qi':'七奇起气','qia':'掐--洽','qiao':'敲桥巧俏','qie':'切茄且窃','qiu':'秋球糗-','qian':'千钱浅欠','qin':'亲琴寝沁','qiang':'枪墙抢呛','qing':'清晴请庆','qiong':'-穷--','qu':'区渠取去','que':'缺瘸-确','quan':'圈全犬劝','qun':'-群--',
  'xi':'西习洗戏','xia':'瞎峡-下','xiao':'消-小笑','xie':'些鞋写谢','xiu':'休-朽袖','xian':'先闲显现','xin':'心--信','xiang':'香祥想象','xing':'星刑醒姓','xiong':'胸雄--','xu':'需徐许续','xue':'靴学雪血','xuan':'宣玄选炫','xun':'熏寻-训',
  'za':'匝杂--','ze':'-则-仄','zi':'资-紫字','zai':'灾-宰在','zei':'-贼--','zao':'糟凿早造','zou':'邹-走奏','zan':'簪咱-赞','zen':'--怎-','zang':'赃--葬','zeng':'增--赠','zong':'宗-总纵','zu':'租足组-','zuo':'-昨左坐','zui':'--嘴最','zuan':'钻-纂-','zun':'尊---',
  'ca':'擦---','ce':'---测','ci':'疵词此次','cai':'猜才彩菜','cao':'操曹草-','cou':'---凑','can':'餐残惨灿','cen':'-岑--','cang':'仓藏--','ceng':'噌层-蹭','cong':'聪从--','cu':'粗--醋','cuo':'搓痤-错','cui':'催-璀脆','cuan':'蹿--窜','cun':'村存-寸',
  'sa':'撒-洒萨','se':'---色','si':'思-死四','sai':'腮--赛','sao':'骚-扫臊','sou':'搜-叟嗽','san':'三-伞散','sen':'森---','sang':'桑-嗓丧','seng':'僧---','song':'松-耸送','su':'苏俗-素','suo':'缩-所-','sui':'虽随髓岁','suan':'酸--算','sun':'孙-损-',
  'zha':'渣闸眨炸','zhe':'遮哲者这','zhi':'知直纸制','zhai':'摘宅窄债','zhao':'招-找照','zhou':'周轴肘皱','zhan':'沾-展站','zhen':'真-枕镇','zhang':'张-掌丈','zheng':'争-整正','zhong':'中-肿众','zhu':'猪竹主住','zhua':'抓-爪-','zhuo':'桌卓--','zhuai':'拽---','zhui':'追--坠','zhuan':'专-转赚','zhun':'谆-准-','zhuang':'装--壮',
  'cha':'插茶-岔','che':'车-扯彻','chi':'吃池尺赤','chai':'拆柴--','chao':'超潮炒-','chou':'抽仇丑臭','chan':'搀蝉产颤','chen':'嗔陈-衬','chang':'昌常厂唱','cheng':'撑成逞秤','chong':'冲崇宠铳','chu':'出除楚处','chua':'欻---','chuo':'戳--辍','chuai':'--揣踹','chui':'吹垂--','chuan':'穿船喘串','chun':'春纯蠢-','chuang':'窗床闯创',
  'sha':'沙-傻煞','she':'奢蛇舍社','shi':'师十史是','shai':'筛--晒','shei':'-谁--','shao':'烧勺少哨','shou':'收熟手受','shan':'山-闪善','shen':'深神审肾','shang':'商-赏上','sheng':'生绳省胜','shu':'书熟暑树','shua':'刷-耍-','shuo':'说--硕','shuai':'衰-甩帅','shui':'-谁水睡','shuan':'栓--涮','shun':'--吮顺','shuang':'双-爽-',
  're':'--惹热','ri':'---日','rao':'-饶扰绕','rou':'-柔-肉','ran':'-然染-','ren':'-人忍认','rang':'-瓤壤让','reng':'扔仍--','rong':'-容冗-','ru':'-如乳入','ruo':'---弱','rui':'--蕊瑞','ruan':'--软-','run':'---润',
  'ya':'鸭牙哑亚','ye':'耶爷也夜','yi':'一移以意','yao':'腰摇咬要','you':'优油有右','yan':'烟盐眼验','yin':'因银饮印','yang':'央羊养样','ying':'英迎影硬','yong':'拥-永用','yu':'淤鱼雨玉','yue':'约--月','yuan':'冤元远院','yun':'晕云允运',
  'wa':'蛙娃瓦袜','wo':'窝-我握','wu':'屋无五物','wai':'歪-崴外','wei':'威围伟位','wan':'弯完碗万','wen':'温文稳问','wang':'汪王网忘','weng':'翁-蓊瓮'
};

// Các trợ từ / âm tiết có thanh nhẹ thực tế trong tiếng phổ thông
const NEUTRAL_TONE_HANZI = {
  'a':'啊','ba':'吧','ma':'吗','me':'么','ne':'呢','le':'了','de':'的',
  'zi':'子','men':'们','ge':'个','zhe':'着','guo':'过','la':'啦','ya':'呀','wa':'哇','na':'哪','o':'哦'
};

/**
 * Tra chữ Hán đại diện chính xác cho đúng (âm tiết gốc + thanh điệu 1..4 hoặc 0)
 */
function getHanziForSyllableTone(base, tone) {
  const norm = stripToneMarks(base);
  const t = Number(tone) || 0;
  if (t === 0) {
    const ch = NEUTRAL_TONE_HANZI[norm] || '';
    return { hanzi: ch, exists: Boolean(ch) };
  }
  if (t >= 1 && t <= 4) {
    const row = TONE_HANZI_TABLE[norm];
    if (row && row[t - 1] && row[t - 1] !== '-') {
      return { hanzi: row[t - 1], exists: true };
    }
  }
  return { hanzi: '', exists: false };
}

/**
 * Trả về danh sách các thanh điệu tồn tại (1..4, 0) cho một âm tiết gốc
 */
function getAvailableTonesForBase(base) {
  const tones = [];
  for (const t of [1, 2, 3, 4, 0]) {
    if (getHanziForSyllableTone(base, t).exists) tones.push(t);
  }
  return tones;
}

const SYLLABLE_HOMOPHONES = {
  'a':'啊阿呵腌','ai':'爱矮挨哀埃癌艾碍','an':'安按暗案岸俺氨','ang':'昂肮','ao':'奥傲熬袄凹澳',
  'ba':'八把爸吧拔巴坝罢霸芭疤','bai':'百白摆败拜柏掰','ban':'半办班般板搬版拌伴斑颁','bang':'帮棒绑旁榜磅邦','bao':'包报保抱宝薄暴爆饱剥雹','bei':'被北备背杯倍悲辈卑碑贝','ben':'本奔笨苯','beng':'崩蹦泵绷','bi':'比必笔毕闭币避鼻壁碧逼蔽臂','bian':'变边便遍编辨辩鞭贬扁','biao':'表标飙彪镖','bie':'别憋瘪蹩','bin':'宾滨彬濒鬓','bing':'并病兵冰饼柄秉','bo':'波播博伯脖剥搏薄泊勃驳','bu':'不步部布补捕怖簿卜哺',
  'ca':'擦拆嚓','cai':'才菜采财猜材裁踩彩蔡','can':'参残惨餐灿蚕惭','cang':'藏仓苍舱沧','cao':'草操曹槽糙','ce':'测策册侧厕','cen':'参岑','ceng':'层曾蹭','cha':'查差茶插察叉岔刹茬','chai':'拆柴差钗','chan':'产颤缠蝉馋搀禅铲阐','chang':'长常场厂唱畅肠尝昌偿敞倡','chao':'超朝吵炒抄潮巢嘲钞','che':'车彻撤扯澈掣','chen':'沉陈趁尘臣晨衬辰称','cheng':'成城程称承诚乘呈撑澄橙秤','chi':'吃持迟池尺赤齿斥翅痴耻匙','chong':'重充冲虫崇宠涌','chou':'抽愁臭仇丑筹酬稠绸','chu':'出初处除楚触础储厨雏畜','chuai':'揣踹','chuan':'穿传船川串喘椽','chuang':'窗床创闯疮','chui':'吹垂锤炊捶','chun':'春纯唇醇蠢椿','chuo':'戳绰辍','ci':'次此词辞慈磁瓷刺赐雌伺','cong':'从聪匆葱丛囱','cou':'凑','cu':'粗促醋簇卒','cuan':'窜篡攒','cui':'催脆翠崔摧粹悴','cun':'村存寸蹲','cuo':'错措搓撮挫厝',
  'da':'大打达答搭瘩沓','dai':'带代待袋戴呆贷歹逮殆','dan':'但单担蛋淡弹胆诞旦丹耽','dang':'当党挡档荡铛','dao':'到道导倒刀岛盗稻悼捣','de':'的得德底','dei':'得','deng':'等登灯邓瞪凳澄','di':'地第低底敌抵帝弟递滴堤笛涤','dia':'嗲','dian':'点电店典垫颠殿淀碘惦','diao':'调掉吊雕钓叼','die':'跌爹叠蝶碟谍迭','ding':'定顶订丁盯钉鼎叮','diu':'丢','dong':'动东懂冬洞冻董栋咚','dou':'都斗豆抖陡兜逗痘','du':'度都读独毒渡肚堵赌督杜妒','duan':'段短断端锻缎','dui':'对队堆兑','dun':'顿盾蹲吨钝炖囤','duo':'多夺躲朵舵堕惰哆',
  'e':'额俄恶饿鹅阿厄遏鄂讹','ei':'诶','en':'恩摁','er':'而二儿耳尔饵贰',
  'fa':'发法罚乏伐阀砝','fan':'反饭翻范犯烦繁凡返贩番帆','fang':'方放房防访仿纺芳妨','fei':'非飞费废肥肺沸匪啡菲','fen':'分份粉纷奋愤粪氛芬焚','feng':'风封丰峰锋疯逢缝奉凤讽','fo':'佛','fou':'否','fu':'服副福复夫父付负富附符府扶幅浮腐抚赴覆肤妇孵傅',
  'ga':'嘎咖尬','gai':'该改盖概钙丐','gan':'干感敢赶甘肝杆秆柑竿','gang':'刚钢港岗纲缸杠','gao':'高告搞稿膏糕羔镐','ge':'个各格哥歌割革阁隔葛鸽搁','gei':'给','gen':'跟根亘','geng':'更耕颈梗耿哽','gong':'工公功共供宫攻弓恭贡巩固','gou':'够构购狗勾沟钩垢苟','gu':'古故顾股骨固鼓孤估谷姑雇辜菇','gua':'挂瓜刮寡褂卦','guai':'怪乖拐','guan':'关管观官馆惯冠贯灌罐','guang':'光广逛','gui':'规贵归鬼桂轨柜跪龟瑰闺','gun':'滚棍辊','guo':'国过果锅郭裹',
  'ha':'哈蛤','hai':'还海害孩咳嗨骇骸','han':'汉含喊寒汗旱函韩罕焊涵','hang':'行航杭夯','hao':'好号毫豪耗浩郝壕嚎','he':'和合河何喝核荷盒贺赫鹤禾吓','hei':'黑嘿','hen':'很恨狠痕','heng':'横衡恒哼亨','hong':'红洪宏轰哄虹鸿烘','hou':'后候厚猴喉吼侯','hu':'护户呼互湖胡虎糊忽弧狐壶沪','hua':'化话花划画华滑哗猾','huai':'坏怀淮徊踝','huan':'换还环欢缓患唤焕痪幻','huang':'黄皇荒慌晃谎煌凰磺','hui':'会回挥汇灰毁辉恢悔绘惠慧贿','hun':'混婚魂昏浑荤','huo':'活火或货获伙祸霍豁',
  'ji':'机及基极级记几集际济计季纪继击既激寄技急鸡挤吉绩疾寂籍肌','jia':'家加价假架驾甲佳嘉夹嫁稼颊','jian':'见间建件健坚简减检尖肩艰兼监践鉴剑键箭煎捡碱剪','jiang':'将讲江奖降疆姜浆蒋酱','jiao':'教交较叫角觉脚校焦胶娇骄焦嚼狡轿饺','jie':'接结界解节阶借街姐皆戒届杰洁捷截竭劫','jin':'进金今近紧尽仅禁斤筋津锦晋浸谨','jing':'经精京静境景净镜竞敬惊警井径晶茎睛','jiong':'窘炯','jiu':'就九久救究旧酒纠舅疚灸','ju':'局具据举居句巨聚剧距拒俱菊橘拘驹','juan':'卷捐倦圈绢眷','jue':'觉决绝掘爵倔厥','jun':'军均君俊菌骏峻',
  'ka':'卡咖喀','kai':'开凯慨楷揩','kan':'看刊勘堪砍坎侃','kang':'康抗扛慷糠','kao':'考靠烤拷','ke':'可科克客课刻颗壳渴咳棵苛磕','ken':'肯恳啃垦','keng':'坑吭','kong':'空控恐孔','kou':'口扣寇抠','ku':'苦库哭酷裤枯窟','kua':'跨夸垮挎','kuai':'快块会筷','kuan':'宽款','kuang':'况狂矿框筐旷眶','kui':'亏愧溃馈窥盔葵魁','kun':'困昆捆坤','kuo':'扩阔括廓',
  'la':'拉啦辣蜡腊垃喇','lai':'来赖莱','lan':'蓝兰烂拦篮览懒栏滥缆','lang':'浪狼朗廊郎螂','lao':'老劳牢捞涝姥烙酪','le':'了乐勒肋','lei':'类累雷泪垒蕾勒肋','leng':'冷愣棱','li':'理力里立利离历例李丽礼励粒梨黎厉厘璃狸','lia':'俩','lian':'连联练脸链恋廉莲镰怜','liang':'两量亮良粮凉梁辆谅晾','liao':'了料疗聊辽寥撩燎','lie':'列烈裂劣猎咧','lin':'林临邻淋磷琳吝麟','ling':'领另零灵令龄岭铃凌陵菱','liu':'流六留刘柳硫溜榴瘤','long':'龙隆笼拢聋垄胧','lou':'楼漏露搂陋篓','lu':'路录陆露卢炉鲁鹿芦颅卤赂','lv':'律率绿旅虑履屡氯驴铝','luan':'乱卵峦挛','lue':'略掠','lun':'论轮伦仑沦抡','luo':'落罗络洛螺逻萝锣裸',
  'ma':'马妈吗嘛骂麻码玛蚂','mai':'买麦卖迈埋脉','man':'满慢漫曼蛮瞒馒蔓','mang':'忙盲茫芒莽氓','mao':'毛冒贸帽猫矛茂貌锚茅','me':'么','mei':'没每美媒妹眉梅煤枚霉魅酶','men':'们门闷焖','meng':'梦蒙猛盟萌锰朦','mi':'米密秘迷蜜谜觅弥靡咪','mian':'面免棉眠绵缅勉娩','miao':'秒苗妙描庙瞄渺','mie':'灭蔑篾','min':'民敏皿闽抿','ming':'明名命鸣铭冥','miu':'谬','mo':'模磨末莫摸墨默膜魔抹陌漠脉','mou':'某谋眸','mu':'目木母幕墓牧募慕沐姆拇',
  'na':'那拿哪纳呐钠娜','nai':'乃耐奶奈氖','nan':'南难男楠喃','nang':'囊','nao':'脑闹恼挠瑙','ne':'呢哪','nei':'内馁','nen':'嫩','neng':'能','ni':'你尼泥逆拟匿腻妮霓','nian':'年念粘碾捻廿','niang':'娘酿','niao':'鸟尿袅','nie':'捏聂孽镊镍','nin':'您','ning':'宁凝拧柠咛','niu':'牛扭纽拗','nong':'农浓弄脓','nu':'努怒奴','nv':'女','nuan':'暖','nue':'虐疟','nuo':'诺挪懦糯',
  'o':'哦噢喔','ou':'欧偶呕殴藕鸥',
  'pa':'怕爬帕趴扒琶','pai':'派排拍牌徘湃','pan':'判盘盼攀叛畔潘磐','pang':'旁胖庞膀磅','pao':'跑炮泡抛袍刨咆','pei':'配培赔陪佩沛胚','pen':'喷盆','peng':'朋碰棚捧彭膨烹蓬鹏','pi':'批皮疲匹劈披脾辟屁僻啤譬','pian':'片偏篇骗便翩','piao':'票飘漂瓢嫖','pie':'撇瞥','pin':'品贫拼频聘拚','ping':'平评瓶凭屏萍坪乒','po':'破迫坡颇婆泼魄泊','pou':'剖','pu':'普铺扑葡谱朴瀑曝脯浦',
  'qi':'起其期气七企奇齐器妻弃启旗棋骑欺漆戚凄泣岂歧','qia':'恰掐洽','qian':'前千钱签浅迁欠牵潜谦铅遣谴虔','qiang':'强抢墙枪腔呛','qiao':'桥敲巧瞧悄壳撬翘侨乔峭','qie':'切且窃怯茄','qin':'亲侵勤琴禽芹钦寝沁','qing':'情请清轻青庆倾晴氢卿擎','qiong':'穷琼','qiu':'求球秋丘囚酋','qu':'去区取曲趋趣驱渠躯屈娶','quan':'全权圈泉劝拳犬券痊','que':'确却缺雀瘸鹊','qun':'群裙',
  'ran':'然燃染冉','rang':'让壤嚷瓤','rao':'绕饶扰','re':'热惹','ren':'人认任忍仁刃韧壬','reng':'仍扔','ri':'日','rong':'容融荣绒熔蓉冗','rou':'肉柔揉','ru':'如入乳辱儒茹蠕','ruan':'软阮','rui':'瑞锐蕊','run':'润闰','ruo':'若弱',
  'sa':'撒洒萨','sai':'赛塞腮鳃','san':'三散伞叁','sang':'桑丧嗓','sao':'扫嫂骚搔','se':'色涩瑟塞','sen':'森','seng':'僧','sha':'杀沙傻砂纱刹啥煞','shai':'晒筛','shan':'山善闪衫扇删擅陕珊赡煽','shang':'上商伤尚赏晌裳墒','shao':'少烧绍稍哨梢勺芍','she':'社设射涉舍蛇舌摄奢赊赦','shei':'谁','shen':'身深神申伸审什甚肾慎沈渗','sheng':'生声省升胜剩盛圣绳牲甥','shi':'是时实事十使世市师始式示士失史室试石识食视势施湿狮诗尸拾矢誓逝','shou':'手受收首守售授瘦兽寿','shu':'书数属术树输束述熟暑署疏舒蔬竖叔鼠淑薯赎','shua':'刷耍','shuai':'率衰摔甩帅','shuan':'栓拴','shuang':'双爽霜','shui':'水谁税睡','shun':'顺瞬吮','shuo':'说硕烁朔','si':'四思死司私丝似寺斯撕饲肆巳','song':'送松宋颂耸讼诵','sou':'搜艘嗽擞','su':'素速诉苏俗宿塑肃粟酥','suan':'算酸蒜','sui':'虽随岁碎遂穗髓隧','sun':'损孙笋','suo':'所缩索锁嗦唆娑',
  'ta':'他她它塔踏塌榻拓','tai':'太台态抬泰胎苔汰','tan':'谈探弹坦叹碳炭坛滩贪摊毯瘫','tang':'堂糖躺汤唐烫趟塘棠','tao':'套讨逃陶桃涛掏淘萄','te':'特','teng':'疼腾藤誉','ti':'提体题替梯踢剔啼蹄屉剃','tian':'天田甜添填舔腆','tiao':'条调跳挑迢眺','tie':'铁贴帖','ting':'听停挺厅庭亭艇廷','tong':'同通统痛童铜筒桐桶瞳彤','tou':'头投透偷','tu':'图土突途涂徒兔吐秃凸屠','tuan':'团湍','tui':'推退腿颓褪蜕','tun':'吞屯囤臀','tuo':'脱托拖妥拓驼陀唾椭',
  'wa':'瓦挖娃蛙袜洼','wai':'外歪','wan':'万完晚湾玩碗顽挽弯丸腕宛婉','wang':'王望网往忘旺汪亡妄枉','wei':'为位委未维微卫危威围违唯伟味尾胃伪慰畏纬喂魏苇','wen':'文问闻稳温吻蚊纹紊','weng':'翁嗡瓮','wo':'我握窝卧沃蜗涡喔','wu':'无五物务武午舞误屋伍乌污雾悟吴巫梧侮坞',
  'xi':'西系息希习细洗喜吸戏惜席袭稀溪锡悉膝昔牺熄媳','xia':'下夏峡吓瞎狭霞虾辖暇','xian':'先现线显限险鲜献县闲贤仙宪弦陷嫌纤衔掀涎','xiang':'想向相像象项香乡响享箱详降祥翔巷','xiao':'小笑校消效销晓肖萧削哮嚣宵箫','xie':'些写协谢鞋械歇斜胁泄卸屑谐蟹邪','xin':'心新信辛薪欣锌芯衅','xing':'行性形兴星型醒幸姓刑杏猩腥','xiong':'雄兄胸凶熊匈','xiu':'修休秀袖绣锈嗅羞朽','xu':'需许续序须虚徐蓄叙畜绪絮旭恤','xuan':'选宣旋悬轩喧玄券','xue':'学雪血削穴靴薛','xun':'寻讯训巡迅循询旬勋熏驯',
  'ya':'亚压牙呀雅押鸭芽哑崖鸦讶','yan':'研眼演言严验延沿烟盐颜岩燕咽艳掩宴彦焰谚堰','yang':'样阳养央洋扬羊氧仰痒秧杨疡','yao':'要药摇邀遥腰咬耀窑妖尧谣肴','ye':'也业夜叶爷野页液冶椰掖','yi':'一以已意议义移易医艺依益亿遗疑仪宜译异抑椅翼疫亦忆乙伊溢夷逸','yin':'因引音银印饮阴隐姻吟瘾荫','ying':'应英影营硬迎赢盈婴鹰樱莹荧蝇','yo':'哟','yong':'用永拥勇泳涌庸咏佣踊','you':'有又由游友右油优邮犹幼诱悠忧幽尤佑','yu':'于与语育余预遇域鱼雨玉宇欲愈裕娱狱誉御愚渔羽浴喻寓郁','yuan':'元员原院远源愿园圆援缘冤渊袁怨猿','yue':'月越约悦跃阅岳粤钥','yun':'运云允韵晕孕匀蕴陨熨',
  'za':'杂砸咱扎','zai':'在再载灾栽宰仔','zan':'赞咱暂攒','zang':'脏葬藏赃','zao':'早造遭糟灶燥噪枣凿澡皂','ze':'则责择泽仄','zei':'贼','zen':'怎','zeng':'增曾赠憎','zha':'扎炸查闸渣眨榨诈乍','zhai':'摘债窄宅斋寨','zhan':'展战占站斩沾盏粘瞻崭栈湛','zhang':'长张章涨掌账丈障杖彰樟','zhao':'找照招着朝赵召兆罩沼昭','zhe':'这着者折哲遮浙蔗辙','zhei':'这','zhen':'真针阵镇震珍振诊枕侦贞斟','zheng':'正政整争证征症郑挣蒸睁筝','zhi':'之只知直制指至治支志质值职纸止智置执殖织芝枝汁脂址滞掷稚','zhong':'中种重众终钟忠肿仲衷','zhou':'周州洲昼舟轴皱骤粥肘宙','zhu':'主住注助著筑柱猪竹逐煮驻嘱朱珠诸株烛铸','zhua':'抓爪','zhuai':'拽','zhuan':'专转传砖赚撰篆','zhuang':'装状壮撞庄桩妆','zhui':'追坠缀锥赘','zhun':'准谆','zhuo':'桌捉卓琢拙酌浊灼着','zi':'自子字资紫仔姿滋籽咨兹姊','zong':'总宗综纵棕踪粽','zou':'走奏揍邹','zu':'组足族祖阻租卒诅','zuan':'钻纂','zui':'最嘴罪醉','zun':'尊遵','zuo':'做作坐座左昨佐琢酢'
};

// Xây dựng bảng tra cứu ngược: Chữ Hán -> Danh sách Pinyin gốc (phục vụ chấm đồng âm STT)
const HANZI_TO_PINYIN = {};
let reverseHanziMapBuilt = false;

function ensureReverseHanziMap() {
  if (reverseHanziMapBuilt) return;
  reverseHanziMapBuilt = true;
  for (const [py, chars] of Object.entries(SYLLABLE_HOMOPHONES)) {
    for (const ch of chars) {
      if (!HANZI_TO_PINYIN[ch]) HANZI_TO_PINYIN[ch] = [];
      if (!HANZI_TO_PINYIN[ch].includes(py)) HANZI_TO_PINYIN[ch].push(py);
    }
  }
  for (const [py, chars] of Object.entries(TONE_HANZI_TABLE)) {
    for (const ch of chars) {
      if (ch === '-') continue;
      if (!HANZI_TO_PINYIN[ch]) HANZI_TO_PINYIN[ch] = [];
      if (!HANZI_TO_PINYIN[ch].includes(py)) HANZI_TO_PINYIN[ch].push(py);
    }
  }
  for (const [markedPy, ch] of Object.entries(PINYIN_HANZI_DICT)) {
    const base = markedPy.toLowerCase()
      .replace(/[āáǎà]/g, 'a').replace(/[ēéěè]/g, 'e')
      .replace(/[īíǐì]/g, 'i').replace(/[ōóǒò]/g, 'o')
      .replace(/[ūúǔù]/g, 'u').replace(/[ǖǘǚǜü]/g, 'v');
    if (!HANZI_TO_PINYIN[ch]) HANZI_TO_PINYIN[ch] = [];
    if (!HANZI_TO_PINYIN[ch].includes(base)) HANZI_TO_PINYIN[ch].push(base);
  }
}

if (typeof window !== 'undefined') {
  if ('requestIdleCallback' in window) {
    window.requestIdleCallback(() => ensureReverseHanziMap(), { timeout: 2500 });
  } else {
    setTimeout(() => ensureReverseHanziMap(), 1200);
  }
}

// =========================================================================
// HÀM ĐẶT DẤU THANH & CHUYỂN ĐỔI PINYIN
// =========================================================================
const TONE_MARKS = {
  'a': ['a', 'ā', 'á', 'ǎ', 'à'],
  'o': ['o', 'ō', 'ó', 'ǒ', 'ò'],
  'e': ['e', 'ē', 'é', 'ě', 'è'],
  'i': ['i', 'ī', 'í', 'ǐ', 'ì'],
  'u': ['u', 'ū', 'ú', 'ǔ', 'ù'],
  'ü': ['ü', 'ǖ', 'ǘ', 'ǚ', 'ǜ']
};

function applyTone(syllable, tone) {
  if (!syllable) return '';
  const t = Number(tone) || 0;
  const clean = syllable.replace(/v/g, 'ü');
  if (t < 1 || t > 4) return clean;
  if (clean.includes('a')) return clean.replace('a', TONE_MARKS.a[t]);
  if (clean.includes('o')) return clean.replace('o', TONE_MARKS.o[t]);
  if (clean.includes('e')) return clean.replace('e', TONE_MARKS.e[t]);
  if (clean.includes('iu')) return clean.replace('u', TONE_MARKS.u[t]);
  if (clean.includes('ui')) return clean.replace('i', TONE_MARKS.i[t]);
  if (clean.includes('i')) return clean.replace('i', TONE_MARKS.i[t]);
  if (clean.includes('u')) return clean.replace('u', TONE_MARKS.u[t]);
  if (clean.includes('ü')) return clean.replace('ü', TONE_MARKS['ü'][t]);
  return clean;
}

function stripToneMarks(str) {
  return String(str || '').toLowerCase()
    .replace(/[āáǎà]/g, 'a').replace(/[ōóǒò]/g, 'o')
    .replace(/[ēéěè]/g, 'e').replace(/[īíǐì]/g, 'i')
    .replace(/[ūúǔù]/g, 'u').replace(/[ǖǘǚǜü]/g, 'v')
    .replace(/[^a-z]/g, '');
}

function detectToneNumber(syllable) {
  if (/[āōēīūǖ]/.test(syllable)) return 1;
  if (/[áóéíúǘ]/.test(syllable)) return 2;
  if (/[ǎǒěǐǔǚ]/.test(syllable)) return 3;
  if (/[àòèìùǜ]/.test(syllable)) return 4;
  return 0;
}

function convertNumberedPinyin(text) {
  return String(text || '').replace(/([a-zA-ZüÜ]+)([1-5])/g, (_, rawSyl, num) => {
    const tone = num === '5' ? 0 : parseInt(num, 10);
    const isCap = rawSyl[0] === rawSyl[0].toUpperCase();
    const converted = applyTone(rawSyl.toLowerCase(), tone);
    return isCap ? converted.charAt(0).toUpperCase() + converted.slice(1) : converted;
  });
}