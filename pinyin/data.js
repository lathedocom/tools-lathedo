// =========================================================================
// DATA.JS - DỮ LIỆU NGỮ ÂM HỌC HANYU PINYIN (100% KHẨU HÌNH VẬT LÝ, KHÔNG TIẾNG BỒI)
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

// =========================================================================
// DỮ LIỆU LỘ TRÌNH NGƯỜI MỚI BẮT ĐẦU (BƯỚC 3 & BƯỚC 4)
// =========================================================================
const BEGINNER_SIMPLE_FINALS = [
  {
    fin: 'a', ipa: '[a]', hz: '啊', py: 'ā',
    lips: 'Mở rộng tự nhiên, không tròn môi',
    tongue: 'Đặt thấp và phẳng ở đáy khoang miệng',
    tip: 'Hạ hàm dưới thoải mái để khoang miệng mở lớn nhất.'
  },
  {
    fin: 'o', ipa: '[ɔ]', hz: '哦', py: 'ō',
    lips: 'Chu tròn đều, độ mở vừa phải',
    tongue: 'Lùi về phía sau, mặt lưỡi nâng mức trung bình',
    tip: 'Giữ khẩu hình môi tròn ổn định từ đầu đến cuối âm.'
  },
  {
    fin: 'e', ipa: '[ɤ]', hz: '鹅', py: 'é',
    lips: 'Mở vừa, hai khóe môi kéo ngang (KHÔNG tròn môi)',
    tongue: 'Lùi về phía sau và nâng lên mức trung-cao',
    tip: 'Giữ nguyên lưỡi của âm [o] nhưng duỗi dẹt môi sang hai bên.'
  },
  {
    fin: 'i', ipa: '[i]', hz: '衣', py: 'yī',
    lips: 'Kéo dẹt sang hai bên, khe môi hẹp',
    tongue: 'Đầu lưỡi chạm răng dưới, mặt lưỡi nâng cao sát vòm cứng',
    tip: 'Cảm nhận rõ mặt lưỡi trước nâng sát lên ngạc cứng.'
  },
  {
    fin: 'u', ipa: '[u]', hz: '屋', py: 'wū',
    lips: 'Chu tròn nhỏ nhất, nhô nhẹ về phía trước',
    tongue: 'Lùi sâu về phía sau, gốc lưỡi nâng cao',
    tip: 'Khẩu hình môi tròn khép nhỏ gần như đang thổi sáo.'
  },
  {
    fin: 'ü', ipa: '[y]', hz: '鱼', py: 'yú',
    lips: 'Chu tròn nhỏ như [u]',
    tongue: 'Giữ nguyên vị trí lưỡi cao phía trước như [i]',
    tip: 'Bước 1: Kéo dài [i]. Bước 2: Giữ yên lưỡi, từ từ chu tròn hai môi lại.'
  }
];

const BEGINNER_INITIAL_ROADMAP = [
  {
    step: 'Nhóm 1', level: 'Dễ nhất', title: 'Hai môi & Môi răng',
    items: ['b', 'p', 'm', 'f'], startInit: 'b', startFin: 'a', demoHz: '八',
    cue: 'Chủ yếu dùng hai môi khép mở. Tập phân biệt luồng hơi không bật (b) và bật mạnh (p).'
  },
  {
    step: 'Nhóm 2', level: 'Cơ bản', title: 'Đầu lưỡi giữa',
    items: ['d', 't', 'n', 'l'], startInit: 'd', startFin: 'a', demoHz: '大',
    cue: 'Đầu lưỡi chạm sát chân răng/lợi trên. Tập phân biệt d (không bật) và t (bật gió mạnh).'
  },
  {
    step: 'Nhóm 3', level: 'Cơ bản', title: 'Gốc lưỡi (Ngạc mềm)',
    items: ['g', 'k', 'h'], startInit: 'g', startFin: 'e', demoHz: '哥',
    cue: 'Nâng phần gốc lưỡi phía sau. Chú ý k là âm tắc bật hơi mạnh, còn h là âm xát liên tục.'
  },
  {
    step: 'Nhóm 4', level: 'Trung bình', title: 'Mặt lưỡi (Kéo khóe môi)',
    items: ['j', 'q', 'x'], startInit: 'j', startFin: 'i', demoHz: '鸡',
    cue: 'Hạ đầu lưỡi sau răng dưới, nâng mặt lưỡi sát ngạc cứng, khóe môi kéo ngang.'
  },
  {
    step: 'Nhóm 5', level: 'Cần luyện kỹ', title: 'Đầu lưỡi trước (Thẳng)',
    items: ['z', 'c', 's'], startInit: 'z', startFin: 'i', demoHz: '资',
    cue: 'Đầu lưỡi duỗi thẳng chạm mặt sau răng trên. Phân biệt không bật (z) và bật hơi (c).'
  },
  {
    step: 'Nhóm 6', level: 'Cần luyện kỹ', title: 'Đầu lưỡi sau (Uốn cong)',
    items: ['zh', 'ch', 'sh', 'r'], startInit: 'zh', startFin: 'i', demoHz: '知',
    cue: 'Cuộn đầu lưỡi lên phía ngạc cứng (sau lợi trên). Với r: giữ lưỡi cong, không rung đầu lưỡi.'
  }
];

// =========================================================================
// MA TRẬN TỔ HỢP CHUẨN PHỔ THÔNG
// =========================================================================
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

// =========================================================================
// KHẨU HÌNH VẬT LÝ CHUẨN CHO THANH MẪU (0% TIẾNG BỒI)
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
// KHẨU HÌNH VẬT LÝ CHUẨN CHO VẬN MẪU (0% TIẾNG BỒI)
// =========================================================================
const FINAL_ARTICULATION = {
  'a':    { ipa: '[a]', guide: 'Mở miệng rộng tự nhiên, lưỡi đặt thấp ở đáy khoang miệng, hai môi thả lỏng không chu tròn.' },
  'o':    { ipa: '[ɔ] / [uɔ]', guide: 'Chu tròn hai môi, lưỡi lùi sau. Lưu ý: sau b, p, m, f môi chu tròn khép nhỏ trước để tạo âm lướt nhẹ [u] rồi mở sang [ɔ].' },
  'e':    { ipa: '[ɤ]', guide: 'Giữ lưỡi lùi sau nâng trung-cao, nhưng kéo hai khóe môi dẹt sang hai bên (KHÔNG tròn môi). Khác với "e" trong ie/üe là âm mở trước [ɛ].' },
  'i':    { ipa: '[i] / [ɿ] / [ʅ]', guide: 'Thông thường là [i] (môi dẹt, mặt lưỡi nâng cao). Đặc biệt: sau z/c/s giữ nguyên lưỡi thẳng [ɿ]; sau zh/ch/sh/r giữ nguyên lưỡi uốn [ʅ] và cho dây thanh rung.' },
  'u':    { ipa: '[u]', guide: 'Chu tròn môi nhỏ nhất, nhô nhẹ về trước, gốc lưỡi lùi sâu và nâng cao.' },
  'ü':    { ipa: '[y]', guide: 'Đặt lưỡi ở vị trí [i] (cao phía trước), giữ nguyên lưỡi rồi chu tròn hai môi nhỏ lại như [u]. Sau j/q/x/y viết bỏ 2 chấm nhưng vẫn giữ môi tròn.' },
  'ie':   { ipa: '[jɛ]', guide: 'Lướt nhanh từ vị trí [i] sang nguyên âm mở nửa trước [ɛ] (hạ nhẹ hàm dưới, môi mở vừa, lưỡi vẫn ở phía trước).' },
  'üe':   { ipa: '[ɥɛ]', guide: 'Bắt đầu với môi tròn lưỡi trước [y], rồi mở môi dẹt nhẹ sang nguyên âm trước [ɛ].' },
  'iu':   { ipa: '[jou]', guide: 'Dạng viết rút gọn của "iou": lướt từ [i] qua âm chuyển [o] nhẹ sang [u] tròn môi. Dấu thanh luôn đặt trên "u".' },
  'ui':   { ipa: '[wei]', guide: 'Dạng viết rút gọn của "uei": lướt từ [u] tròn môi qua âm chuyển [e] nhẹ sang [i] dẹt môi. Dấu thanh luôn đặt trên "i".' },
  'un':   { ipa: '[wən]', guide: 'Dạng viết rút gọn của "uen": bắt đầu tròn môi [u], lướt qua nguyên âm giữa thư giãn [ə] rồi nâng đầu lưỡi chạm lợi trên kết thúc bằng [-n].' },
  'ian':  { ipa: '[jɛn]', guide: 'Lướt từ [i] sang nguyên âm mở nửa trước [ɛ] (KHÔNG hạ hàm mở to thành [a]), rồi nâng đầu lưỡi chạm lợi trên đóng bằng [-n].' },
  'üan':  { ipa: '[ɥɛn]', guide: 'Bắt đầu tròn môi [y], lướt sang nguyên âm mở nửa trước [ɛ] (không mở to thành [a]), rồi kết thúc đầu lưỡi chạm lợi trên [-n].' },
  'an':   { ipa: '[an]', guide: 'Mở miệng rõ với [a] phía trước, sau đó nâng ĐẦU LƯỠI chạm lợi trên để kết thúc luồng hơi qua mũi trước [-n].' },
  'ang':  { ipa: '[ɑŋ]', guide: 'Mở rộng họng với [ɑ] phía sau, hạ đầu lưỡi và nâng GỐC LƯỠI chạm ngạc mềm để âm vang sâu ở mũi sau [-ŋ].' },
  'en':   { ipa: '[ən]', guide: 'Nguyên âm giữa thư giãn [ə], sau đó nâng ĐẦU LƯỠI chạm lợi trên để đóng âm bằng mũi trước [-n].' },
  'eng':  { ipa: '[əŋ]', guide: 'Nguyên âm giữa thư giãn [ə], hạ đầu lưỡi và nâng GỐC LƯỠI chạm ngạc mềm để cộng hưởng ở mũi sau [-ŋ].' },
  'ong':  { ipa: '[ʊŋ]', guide: 'Giữ môi chu tròn ngay từ đầu [ʊ] và nâng gốc lưỡi chạm ngạc mềm kết thúc vang ở mũi sau [-ŋ].' },
  'er':   { ipa: '[ɚ]', guide: 'Phát âm nguyên âm giữa [ə] đồng thời cuộn đầu lưỡi lên hướng về phía ngạc cứng trong suốt âm tiết.' }
};

// =========================================================================
// 16 ÂM TIẾT ĐỌC THẲNG (0% TIẾNG BỒI)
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

// =========================================================================
// QUY TẮC BIẾN ĐIỆU
// =========================================================================
const TONE_SANDHI_CARDS = [
  {
    title: 'Biến điệu Thanh 3: 3 + 3 → 2 + 3',
    desc: 'Hai thanh 3 đứng liền nhau, thanh 3 thứ nhất đổi thành thanh 2 (đi lên).',
    examples: [
      { hz: '你好', write: 'nǐ hǎo', read: 'ní hǎo', mean: 'Xin chào' },
      { hz: '我很好', write: 'wǒ hěn hǎo', read: 'wó hén hǎo (2 thanh 3 đầu thành thanh 2)', mean: 'Tôi rất khỏe' }
    ]
  },
  {
    title: 'Nửa Thanh 3 (Half 3rd Tone)',
    desc: 'Khi thanh 3 đứng trước thanh 1, 2, 4 hoặc thanh nhẹ: CHỈ hạ trầm (2→1), KHÔNG móc giọng lên!',
    examples: [
      { hz: '老师', write: 'lǎoshī', read: 'lǎo(21) + shī', mean: 'Giáo viên' },
      { hz: '很大', write: 'hěn dà', read: 'hěn(21) + dà', mean: 'Rất to' }
    ]
  },
  {
    title: 'Biến điệu của 一 (yī)',
    desc: 'Đứng độc lập / đếm số đọc yī; trước thanh 4 → đổi thành yí; trước thanh 1, 2, 3 → đổi thành yì.',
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
// THẺ SO SÁNH KHẨU HÌNH VẬT LÝ (0% TIẾNG BỒI)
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
  'ā':'啊','á':'啊','ǎ':'啊','à':'啊','ō':'哦','ó':'哦','ǒ':'哦','ò':'哦','ē':'阿','é':'鹅','ě':'恶','è':'饿',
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
  'hē':'喝','hé':'和','hě':'荷','hè':'贺','hǎo':'好','hào':'号','hěn':'很',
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
(function buildReverseHanziMap() {
  for (const [py, chars] of Object.entries(SYLLABLE_HOMOPHONES)) {
    for (const ch of chars) {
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
})();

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