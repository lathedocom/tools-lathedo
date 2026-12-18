// ==========================================
// 2. KHO CÂU MẪU THEO 7 CHƯƠNG
// ==========================================
const SAMPLE_CATEGORIES = [
  {
    id: 's1', icon: 'graphic_eq', title: 'Nguyên âm đơn',
    items: [
      { text: 'Please leave the green sheet on the seat.', ipa: '/pliːz liːv ðə ɡɹiːn ʃiːt‿ɑːn ðə siːt ↘/', tone: 'Xuống giọng ↘', link: 'sheet‿on', focus: 'Căng khóe miệng /iː/' },
      { text: 'Tim is sitting in the big ship.', ipa: '/tɪm‿ɪz ˈsɪdɪŋ‿ɪn ðə bɪɡ ʃɪp ↘/', tone: 'Xuống giọng ↘', link: 'Tim‿is, sitting‿in', focus: 'Thả lỏng cơ mặt /ɪ/' },
      { text: 'The black cat sat on a flat mat.', ipa: '/ðə blæk kæt sæt‿ɑːn‿ə flæt mæt ↘/', tone: 'Xuống giọng ↘', link: 'sat‿on‿a', focus: 'Hạ hàm sâu /æ/' },
      { text: 'Tom got a hot coffee at the shop.', ipa: '/tɑːm ɡɑːd‿ə hɑːt ˈkɔːfi‿ʲæt ðə ʃɑːp ↘/', tone: 'Xuống giọng ↘', link: 'got‿a, coffee‿ʲat', focus: 'Mở hàm không tròn môi /ɑː/' },
      { text: 'The early bird learns to work first.', ipa: '/ði‿ʲˈɝːli bɝːd lɝːnz tə wɝːk fɝːst ↘/', tone: 'Xuống giọng ↘', link: 'The‿ʲearly', focus: 'Cong lưỡi Mỹ /ɝː/' },
      { text: 'Look at that good cook book.', ipa: '/lʊk‿æt ðæt ɡʊd kʊk bʊk ↘/', tone: 'Xuống giọng ↘', link: 'Look‿at', focus: 'Âm chùng /ʊ/' }
    ]
  },
  {
    id: 's2', icon: 'trending_up', title: 'Nguyên âm đôi',
    items: [
      { text: 'James made a great cake today.', ipa: '/dʒeɪmz meɪd‿ə ɡɹeɪt keɪk təˈdeɪ ↘/', tone: 'Xuống giọng ↘', link: 'made‿a', focus: 'Trượt âm /eɪ/' },
      { text: 'Go home and close the window slowly.', ipa: '/ɡoʊ hoʊm‿ən kloʊz ðə ˈwɪndoʊ ˈsloʊli ↘/', tone: 'Xuống giọng ↘', link: 'home‿and', focus: 'Chu tròn cuối âm /oʊ/' },
      { text: 'I would like to drive at night.', ipa: '/aɪ wʊd laɪk tə dɹaɪv‿æt naɪt ↘/', tone: 'Xuống giọng ↘', link: 'drive‿at', focus: 'Trượt sâu /aɪ/' },
      { text: 'Come down to our house around town.', ipa: '/kʌm daʊn tuː‿ʷaʊɚ haʊs‿əˈɹaʊnd taʊn ↘/', tone: 'Xuống giọng ↘', link: 'to‿ʷour, house‿around', focus: 'Trượt tròn môi /aʊ/' },
      { text: 'The boy enjoyed the joyful noise.', ipa: '/ðə bɔɪ‿ʲɪnˈdʒɔɪd ðə ˈdʒɔɪfəl nɔɪz ↘/', tone: 'Xuống giọng ↘', link: 'boy‿ʲenjoyed', focus: 'Tròn sang dẹt /ɔɪ/' }
    ]
  },
  {
    id: 's3', icon: 'record_voice_over', title: 'Phụ âm Mỹ',
    items: [
      { text: 'I think thirty-three athletes are healthy.', ipa: '/aɪ θɪŋk ˈθɝːdi θɹiː ˈæθliːts‿ɑːɹ ˈhɛlθi ↘/', tone: 'Xuống giọng ↘', link: 'athletes‿are', focus: 'Thè lưỡi vô thanh /θ/' },
      { text: 'My mother and father like this weather.', ipa: '/maɪ ˈmʌðɚ‿ən ˈfɑːðɚ laɪk ðɪs ˈwɛðɚ ↘/', tone: 'Xuống giọng ↘', link: 'mother‿and', focus: 'Thè lưỡi rung cổ /ð/' },
      { text: 'Richard drove his red car around the road.', ipa: '/ˈɹɪtʃɚd dɹoʊv hɪz ɹɛd kɑːɹ‿əˈɹaʊnd ðə ɹoʊd ↘/', tone: 'Xuống giọng ↘', link: 'car‿around', focus: 'Cuộn lưỡi /ɹ/' },
      { text: 'All the little people will call later.', ipa: '/ɔːl ðə ˈlɪdəl ˈpiːpəl wɪl kɔːl ˈleɪdɚ ↘/', tone: 'Xuống giọng ↘', link: 'Flap T (little, later)', focus: 'Dark L cuối từ /l/' },
      { text: 'She sells fresh fish at the shore shop.', ipa: '/ʃi sɛlz fɹɛʃ fɪʃ‿æt ðə ʃɔːɹ ʃɑːp ↘/', tone: 'Xuống giọng ↘', link: 'fish‿at', focus: 'Phân biệt /ʃ/ và /s/' },
      { text: 'George just joined a new language project.', ipa: '/dʒɔːɹdʒ dʒʌst dʒɔɪnd‿ə nuː ˈlæŋɡwɪdʒ ˈpɹɑːdʒɛkt ↘/', tone: 'Xuống giọng ↘', link: 'joined‿a', focus: 'Âm bật rung /dʒ/' }
    ]
  },
  {
    id: 's4', icon: 'spellcheck', title: 'Đuôi -ED / -S',
    items: [
      { text: 'We waited and decided together.', ipa: '/wi ˈweɪtɪd‿ən dɪˈsaɪdɪd təˈɡɛðɚ ↘/', tone: 'Xuống giọng ↘', link: 'waited‿and', focus: 'Đuôi -ed đọc /ɪd/' },
      { text: 'She worked hard and washed the car.', ipa: '/ʃi wɝːkt hɑːɹd‿ən wɑːʃt ðə kɑːɹ ↘/', tone: 'Xuống giọng ↘', link: 'hard‿and', focus: 'Đuôi -ed đọc /t/' },
      { text: 'He called me and played music.', ipa: '/hi kɔːld mi‿ʲən pleɪd ˈmjuːzɪk ↘/', tone: 'Xuống giọng ↘', link: 'me‿ʲand', focus: 'Đuôi -ed đọc /d/' },
      { text: 'She washes dishes and watches movies.', ipa: '/ʃi ˈwɑːʃɪz ˈdɪʃɪz‿ən ˈwɑːtʃɪz ˈmuːviz ↘/', tone: 'Xuống giọng ↘', link: 'dishes‿and', focus: 'Đuôi -es đọc /ɪz/' },
      { text: 'He puts three books on the desks.', ipa: '/hi pʊts θɹiː bʊks‿ɑːn ðə dɛsks ↘/', tone: 'Xuống giọng ↘', link: 'books‿on', focus: 'Đuôi -s đọc /s/' },
      { text: 'My friends love dogs and movies.', ipa: '/maɪ fɹɛndz lʌv dɔːɡz‿ən ˈmuːviz ↘/', tone: 'Xuống giọng ↘', link: 'dogs‿and', focus: 'Đuôi -s đọc /z/' }
    ]
  },
  {
    id: 's5', icon: 'bolt', title: 'Biến âm Mỹ',
    items: [
      { text: 'Water is better than coffee in the city.', ipa: '/ˈwɔːdɚ‿ɪz ˈbɛdɚ ðən ˈkɔːfi‿ʲɪn ðə ˈsɪdi ↘/', tone: 'Xuống giọng ↘', link: 'Water‿is, coffee‿ʲin', focus: 'Flap T (water, better, city)' },
      { text: 'What a good idea to get a bottle of water.', ipa: '/ˈwʌdə ɡʊd‿aɪˈdiːə tə ˈɡɛdə ˈbɑːdəl‿əv ˈwɔːdɚ ↘/', tone: 'Xuống giọng ↘', link: 'What‿a, good‿idea, bottle‿of', focus: 'Flap T liên hoàn' },
      { text: 'I have an interview at twenty in the center.', ipa: '/aɪ hæv‿ən‿ˈɪnɚvjuː‿ʷæt ˈtwɛni‿ʲɪn ðə ˈsɛnɚ ↘/', tone: 'Xuống giọng ↘', link: 'have‿an‿interview', focus: 'Silent T sau N' },
      { text: 'Did you get your ticket yet?', ipa: '/ˈdɪdʒu ɡɛtʃɚ ˈtɪkɪt jɛt ↗/', tone: 'Lên giọng ↗ (Yes/No)', link: 'Did‿you → /dɪdʒu/, get‿your → /ɡɛtʃɚ/', focus: 'Đồng hóa âm + Lên giọng' },
      { text: 'Nice to meet you at the mountain.', ipa: '/naɪs tə ˈmiːtʃu‿ʷæt ðə ˈmaʊnʔn̩ ↘/', tone: 'Xuống giọng ↘', link: 'meet‿you → /miːtʃu/', focus: 'Đồng hóa + Glottal Stop' }
    ]
  },
  {
    id: 's6', icon: 'equalizer', title: 'Trọng âm & Giọng',
    items: [
      { text: 'What is your name?', ipa: '/wʌt‿ɪz jʊɹ neɪm ↘/', tone: 'Xuống giọng ↘ (WH-)', link: 'What‿is', focus: 'Câu hỏi WH- xuống giọng' },
      { text: 'Do you like hot coffee?', ipa: '/də ju laɪk hɑːt ˈkɔːfi ↗/', tone: 'Lên giọng ↗ (Yes/No)', link: 'Giảm âm: do → /də/', focus: 'Câu hỏi Yes/No lên giọng' },
      { text: 'Where do you live and work?', ipa: '/wɛɹ də ju lɪv‿ən wɝːk ↘/', tone: 'Xuống giọng ↘ (WH-)', link: 'live‿and', focus: 'Câu hỏi WH- xuống giọng' },
      { text: 'Are you ready to start now?', ipa: '/ɑːɹ ju ˈɹɛdi tə stɑːɹt naʊ ↗/', tone: 'Lên giọng ↗ (Yes/No)', link: 'Giảm âm: to → /tə/', focus: 'Lên giọng từ cuối' },
      { text: 'I bought apples, bananas, and milk.', ipa: '/aɪ bɔːt‿ˈæpəlz ↗, bəˈnænəz ↗, ən mɪlk ↘/', tone: 'Lên ↗, Lên ↗, Xuống ↘', link: 'bought‿apples', focus: 'Ngữ điệu liệt kê' }
    ]
  },
  {
    id: 's7', icon: 'link', title: 'Nối âm',
    items: [
      { text: 'Pick it up right away.', ipa: '/pɪk‿ɪd‿ʌp ɹaɪd‿əˈweɪ ↘/', tone: 'Xuống giọng ↘', link: 'Pick‿it‿up, right‿away', focus: 'Phụ âm ‿ Nguyên âm' },
      { text: 'Turn off the light and check in.', ipa: '/tɝːn‿ɔːf ðə laɪd‿ən tʃɛk‿ɪn ↘/', tone: 'Xuống giọng ↘', link: 'Turn‿off, light‿and, check‿in', focus: 'Nối liền cụm động từ' },
      { text: 'Have a good day at the bus stop.', ipa: '/hæv‿ə ɡʊd‿deɪ‿ʲæt ðə bʌs‿stɑːp ↘/', tone: 'Xuống giọng ↘', link: 'good‿day, bus‿stop', focus: 'Phụ âm trùng ‿ Phụ âm' },
      { text: 'Let\'s go out and do it now.', ipa: '/lɛts ɡoʊ‿ʷaʊd‿ən duː‿ʷɪt naʊ ↘/', tone: 'Xuống giọng ↘', link: 'go‿ʷout, do‿ʷit', focus: 'Âm đệm /w/' },
      { text: 'I agree that we see it clearly.', ipa: '/aɪ‿ʲəˈɡɹiː ðæt wi siː‿ʲɪt ˈklɪɹli ↘/', tone: 'Xuống giọng ↘', link: 'I‿ʲagree, see‿ʲit', focus: 'Âm đệm /j/' }
    ]
  }
];

const FREE_QUICK_EXAMPLES = [
  'What is your name?',
  'Do you want to pick it up right now?',
  'Water is better than coffee in the city.',
  'Let\'s go out and see it together.',
  'I bought apples, bananas, and milk.'
];

// ==========================================
// 4. NGÂN HÀNG LUYỆN TAI 6 CHỦ ĐỀ CHUYÊN SÂU
// ==========================================
const DRILL_CATEGORIES = [
  { id: 'all', icon: 'apps', title: 'Tất cả' },
  { id: 'vowels', icon: 'graphic_eq', title: 'Nguyên âm dễ nhầm' },
  { id: 'consonants', icon: 'record_voice_over', title: 'Phụ âm dễ nhầm' },
  { id: 'endings', icon: 'spellcheck', title: 'Đuôi -ED / -S' },
  { id: 'stress', icon: 'equalizer', title: 'Trọng âm' },
  { id: 'intonation', icon: 'trending_up', title: 'Ngữ điệu' },
  { id: 'linking', icon: 'link', title: 'Nối âm' }
];

const DRILL_BANK = [
  // 1. Nguyên âm dễ nhầm
  { cat: 'vowels', label: 'Nguyên âm dễ nhầm', prompt: 'Nghe và chọn đúng từ:', audio: 'sheep', answer: 'sheep /ʃiːp/', options: ['sheep /ʃiːp/', 'ship /ʃɪp/'], hint: 'Căng khóe miệng /iː/ (sheep) vs. Thả lỏng cơ mặt /ɪ/ (ship).' },
  { cat: 'vowels', label: 'Nguyên âm dễ nhầm', prompt: 'Nghe và chọn đúng từ:', audio: 'ship', answer: 'ship /ʃɪp/', options: ['sheep /ʃiːp/', 'ship /ʃɪp/'], hint: 'Âm /ɪ/ thả lỏng và gọn hơn /iː/.' },
  { cat: 'vowels', label: 'Nguyên âm dễ nhầm', prompt: 'Nghe và chọn đúng từ:', audio: 'bad', answer: 'bad /bæd/', options: ['bed /bɛd/', 'bad /bæd/'], hint: 'Âm /æ/ hạ hàm sâu và mở rộng miệng hơn /ɛ/.' },
  { cat: 'vowels', label: 'Nguyên âm dễ nhầm', prompt: 'Nghe và chọn đúng từ:', audio: 'bed', answer: 'bed /bɛd/', options: ['bed /bɛd/', 'bad /bæd/'], hint: 'Âm /ɛ/ mở hàm vừa tự nhiên, gọn hơn /æ/.' },
  { cat: 'vowels', label: 'Nguyên âm dễ nhầm', prompt: 'Nghe và chọn đúng từ:', audio: 'full', answer: 'full /fʊl/', options: ['full /fʊl/', 'fool /fuːl/'], hint: 'Âm /ʊ/ thả lỏng môi vs. /uː/ chu môi tròn căng.' },
  { cat: 'vowels', label: 'Nguyên âm dễ nhầm', prompt: 'Nghe và chọn đúng từ:', audio: 'pool', answer: 'pool /puːl/', options: ['pull /pʊl/', 'pool /puːl/'], hint: 'Âm /uː/ chu môi tròn và kéo dài hơn /ʊ/.' },
  { cat: 'vowels', label: 'Nguyên âm dễ nhầm', prompt: 'Nghe và chọn đúng từ:', audio: 'cup', answer: 'cup /kʌp/', options: ['cop /kɑːp/', 'cup /kʌp/'], hint: 'Âm /ʌ/ ngắn ở trung tâm vs. /ɑː/ mở rộng hàm sâu.' },
  { cat: 'vowels', label: 'Nguyên âm dễ nhầm', prompt: 'Nghe và chọn đúng từ:', audio: 'work', answer: 'work /wɝːk/', options: ['work /wɝːk/', 'walk /wɔːk/'], hint: 'Âm /ɝː/ cuộn lưỡi Mỹ rõ rệt vs. /ɔː/ tròn môi không cong lưỡi.' },

  // 2. Phụ âm dễ nhầm
  { cat: 'consonants', label: 'Phụ âm dễ nhầm', prompt: 'Nghe và chọn đúng từ:', audio: 'thank', answer: 'thank /θæŋk/', options: ['thank /θæŋk/', 'tank /tæŋk/'], hint: 'Âm /θ/ thổi gió đầu lưỡi giữa hai răng vs. /t/ bật hơi sau răng.' },
  { cat: 'consonants', label: 'Phụ âm dễ nhầm', prompt: 'Nghe và chọn đúng từ:', audio: 'they', answer: 'they /ðeɪ/', options: ['they /ðeɪ/', 'day /deɪ/'], hint: 'Âm /ð/ đầu lưỡi giữa hai răng rung cổ vs. /d/ lưỡi chạm gờ lợi.' },
  { cat: 'consonants', label: 'Phụ âm dễ nhầm', prompt: 'Nghe và chọn đúng từ:', audio: 'right', answer: 'right /ɹaɪt/', options: ['right /ɹaɪt/', 'light /laɪt/'], hint: 'Âm /ɹ/ cuộn lưỡi không chạm vòm vs. /l/ đầu lưỡi chạm lợi trên.' },
  { cat: 'consonants', label: 'Phụ âm dễ nhầm', prompt: 'Nghe và chọn đúng từ:', audio: 'she', answer: 'she /ʃiː/', options: ['she /ʃiː/', 'see /siː/'], hint: 'Âm /ʃ/ chu tròn môi tạo tiếng gió dày vs. /s/ môi dẹt sắc.' },
  { cat: 'consonants', label: 'Phụ âm dễ nhầm', prompt: 'Nghe và chọn đúng từ:', audio: 'jeep', answer: 'jeep /dʒiːp/', options: ['cheap /tʃiːp/', 'jeep /dʒiːp/'], hint: 'Âm /dʒ/ hữu thanh rung cổ vs. /tʃ/ vô thanh bật gió.' },
  { cat: 'consonants', label: 'Phụ âm dễ nhầm', prompt: 'Nghe và chọn đúng từ:', audio: 'leave', answer: 'leave /liːv/', options: ['leaf /liːf/', 'leave /liːv/'], hint: 'Âm cuối /v/ rung cổ và làm nguyên âm trước nó dài hơn /f/.' },
  { cat: 'consonants', label: 'Phụ âm dễ nhầm', prompt: 'Nghe và chọn đúng từ:', audio: 'prize', answer: 'prize /pɹaɪz/', options: ['price /pɹaɪs/', 'prize /pɹaɪz/'], hint: 'Âm cuối /z/ hữu thanh rung cổ vs. /s/ vô thanh sắc gọn.' },

  // 3. Đuôi -ED & -S/-ES
  { cat: 'endings', label: 'Đuôi -ED / -S', prompt: 'Nghe từ và chọn cách phát âm ĐUÔI -ED đúng:', audio: 'worked', answer: 'Đuôi /t/ — worked /wɝːkt/', options: ['Đuôi /t/ — worked /wɝːkt/', 'Đuôi /ɪd/ — /ˈwɝːkɪd/', 'Đuôi /d/ — /wɝːkd/'], hint: 'work kết thúc bằng âm vô thanh /k/ → đuôi -ed đọc gọn thành /t/ (1 âm tiết).' },
  { cat: 'endings', label: 'Đuôi -ED / -S', prompt: 'Nghe từ và chọn cách phát âm ĐUÔI -ED đúng:', audio: 'wanted', answer: 'Đuôi /ɪd/ — wanted /ˈwɑːntɪd/', options: ['Đuôi /ɪd/ — wanted /ˈwɑːntɪd/', 'Đuôi /t/ — /wɑːntt/', 'Đuôi /d/ — /wɑːntd/'], hint: 'want kết thúc bằng /t/ → đuôi -ed đọc thêm 1 âm tiết /ɪd/.' },
  { cat: 'endings', label: 'Đuôi -ED / -S', prompt: 'Nghe từ và chọn cách phát âm ĐUÔI -ED đúng:', audio: 'called', answer: 'Đuôi /d/ — called /kɔːld/', options: ['Đuôi /d/ — called /kɔːld/', 'Đuôi /t/ — /kɔːlt/', 'Đuôi /ɪd/ — /ˈkɔːlɪd/'], hint: 'call kết thúc bằng âm hữu thanh /l/ → đuôi -ed đọc gọn thành /d/.' },
  { cat: 'endings', label: 'Đuôi -ED / -S', prompt: 'Nghe từ và chọn cách phát âm ĐUÔI -S/-ES đúng:', audio: 'watches', answer: 'Đuôi /ɪz/ — watches /ˈwɑːtʃɪz/', options: ['Đuôi /ɪz/ — watches /ˈwɑːtʃɪz/', 'Đuôi /s/ — /wɑːtʃs/', 'Đuôi /z/ — /wɑːtʃz/'], hint: 'watch kết thúc bằng âm xuýt /tʃ/ → thêm 1 âm tiết /ɪz/.' },
  { cat: 'endings', label: 'Đuôi -ED / -S', prompt: 'Nghe từ và chọn cách phát âm ĐUÔI -S/-ES đúng:', audio: 'books', answer: 'Đuôi /s/ — books /bʊks/', options: ['Đuôi /s/ — books /bʊks/', 'Đuôi /z/ — /bʊkz/', 'Đuôi /ɪz/ — /ˈbʊkɪz/'], hint: 'book kết thúc bằng âm vô thanh /k/ → đuôi -s đọc là /s/.' },
  { cat: 'endings', label: 'Đuôi -ED / -S', prompt: 'Nghe từ và chọn cách phát âm ĐUÔI -S/-ES đúng:', audio: 'dogs', answer: 'Đuôi /z/ — dogs /dɔːɡz/', options: ['Đuôi /z/ — dogs /dɔːɡz/', 'Đuôi /s/ — /dɔːɡs/', 'Đuôi /ɪz/ — /ˈdɔːɡɪz/'], hint: 'dog kết thúc bằng âm hữu thanh /ɡ/ → đuôi -s đọc rung thành /z/.' },

  // 4. Trọng âm (Stress)
  { cat: 'stress', label: 'Trọng âm', prompt: 'Nghe từ và chọn đúng âm tiết được NHẤN TRỌNG ÂM:', audio: 'photography', answer: 'pho-TO-gra-phy (/fəˈtɑːɡɹəfi/)', options: ['PHO-to-gra-phy (âm 1)', 'pho-TO-gra-phy (/fəˈtɑːɡɹəfi/)', 'pho-to-GRA-phy (âm 3)'], hint: 'Nhấn mạnh và cao ở âm tiết 2 (TO), các âm khác giảm thành /ə/.' },
  { cat: 'stress', label: 'Trọng âm', prompt: 'Nghe từ và chọn đúng âm tiết được NHẤN TRỌNG ÂM:', audio: 'economy', answer: 'e-CO-no-my (/ɪˈkɑːnəmi/)', options: ['E-co-no-my (âm 1)', 'e-CO-no-my (/ɪˈkɑːnəmi/)', 'e-co-NO-my (âm 3)'], hint: 'Nhấn rõ âm tiết 2 (CO) với nguyên âm mở /ɑː/.' },
  { cat: 'stress', label: 'Trọng âm', prompt: 'Nghe từ và chọn đúng âm tiết được NHẤN TRỌNG ÂM:', audio: 'information', answer: 'in-for-MA-tion (/ˌɪnfɚˈmeɪʃən/)', options: ['IN-for-ma-tion (âm 1)', 'in-FOR-ma-tion (âm 2)', 'in-for-MA-tion (/ˌɪnfɚˈmeɪʃən/)'], hint: 'Quy tắc vàng: Từ kết thúc bằng -tion luôn nhấn vào âm tiết ngay trước nó (MA).' },
  { cat: 'stress', label: 'Trọng âm', prompt: 'Nghe từ và chọn đúng âm tiết được NHẤN TRỌNG ÂM:', audio: 'development', answer: 'de-VE-lop-ment (/dɪˈvɛləpmənt/)', options: ['DE-ve-lop-ment (âm 1)', 'de-VE-lop-ment (/dɪˈvɛləpmənt/)', 'de-ve-LOP-ment (âm 3)'], hint: 'Nhấn cao và dài ở âm tiết 2 (VE).' },
  { cat: 'stress', label: 'Trọng âm', prompt: 'Nghe từ và chọn đúng âm tiết được NHẤN TRỌNG ÂM:', audio: 'important', answer: 'im-POR-tant (/ɪmˈpɔːɹʔn̩t/)', options: ['IM-por-tant (âm 1)', 'im-POR-tant (/ɪmˈpɔːɹʔn̩t/)', 'im-por-TANT (âm 3)'], hint: 'Nhấn mạnh ở âm tiết 2 (POR), kết hợp Glottal Stop ở cuối.' },

  // 5. Ngữ điệu (Intonation)
  { cat: 'intonation', label: 'Ngữ điệu', prompt: 'Nghe câu và xác định hướng ngữ điệu cuối câu:', audio: 'Do you like hot coffee?', answer: 'Lên giọng ↗ (Câu hỏi Yes/No)', options: ['Lên giọng ↗ (Câu hỏi Yes/No)', 'Xuống giọng ↘ (Câu hỏi WH- / Trần thuật)'], hint: '"Do you like hot coffee?" là câu hỏi Yes/No → Lên giọng ↗ ở từ cuối.' },
  { cat: 'intonation', label: 'Ngữ điệu', prompt: 'Nghe câu và xác định hướng ngữ điệu cuối câu:', audio: 'What is your name?', answer: 'Xuống giọng ↘ (Câu hỏi WH-)', options: ['Lên giọng ↗ (Câu hỏi Yes/No)', 'Xuống giọng ↘ (Câu hỏi WH-)'], hint: '"What is your name?" là câu hỏi WH- → Xuống giọng ↘ tự nhiên ở "name".' },
  { cat: 'intonation', label: 'Ngữ điệu', prompt: 'Nghe câu và xác định hướng ngữ điệu cuối câu:', audio: 'Are you ready to start now?', answer: 'Lên giọng ↗ (Câu hỏi Yes/No)', options: ['Lên giọng ↗ (Câu hỏi Yes/No)', 'Xuống giọng ↘ (Câu hỏi WH-)'], hint: 'Câu hỏi bắt đầu bằng "Are you..." là câu hỏi Yes/No → Lên giọng ↗.' },
  { cat: 'intonation', label: 'Ngữ điệu', prompt: 'Nghe câu và xác định hướng ngữ điệu cuối câu:', audio: 'Where do you live and work?', answer: 'Xuống giọng ↘ (Câu hỏi WH-)', options: ['Lên giọng ↗ (Câu hỏi Yes/No)', 'Xuống giọng ↘ (Câu hỏi WH-)'], hint: 'Câu hỏi bắt đầu bằng "Where..." luôn xuống giọng ↘ ở cuối.' },

  // 6. Nối âm & Biến âm (Linking)
  { cat: 'linking', label: 'Nối âm & Biến âm', prompt: 'Nghe cụm nối âm tự nhiên và chọn câu đúng:', audio: 'Pick it up right away.', answer: 'Pick it up right away. (/pɪk‿ɪd‿ʌp/)', options: ['Pick it up right away. (/pɪk‿ɪd‿ʌp/)', 'Pack a cup right away.'], hint: 'Phụ âm nối nguyên âm: "Pick it up" đọc liền như "pi-ki-dup".' },
  { cat: 'linking', label: 'Nối âm & Biến âm', prompt: 'Nghe cụm nối âm tự nhiên và chọn câu đúng:', audio: 'Nice to meet you!', answer: 'Nice to meet you! (/naɪs tə ˈmiːtʃu/)', options: ['Nice to meet you! (/naɪs tə ˈmiːtʃu/)', 'Nice to beat you!'], hint: 'Đồng hóa âm t + y → /tʃ/ ("mee-chu").' },
  { cat: 'linking', label: 'Nối âm & Biến âm', prompt: 'Nghe cụm nối âm tự nhiên và chọn câu đúng:', audio: 'Turn off the light.', answer: 'Turn off the light. (/tɝːn‿ɔːf/)', options: ['Turn off the light. (/tɝːn‿ɔːf/)', 'Turn on the night.'], hint: 'Phụ âm /n/ nối sang /ɔː/ thành "tur-noff".' },
  { cat: 'linking', label: 'Nối âm & Biến âm', prompt: 'Nghe cụm nối âm tự nhiên và chọn câu đúng:', audio: 'Let us go out and do it.', answer: 'Let us go out and do it. (/ɡoʊ‿ʷaʊt/)', options: ['Let us go out and do it. (/ɡoʊ‿ʷaʊt/)', 'Let us go down and buy it.'], hint: 'Chèn âm đệm /w/: "go-wout" và "do-wit".' },
  { cat: 'linking', label: 'Nối âm & Biến âm', prompt: 'Nghe cụm biến âm Mỹ và chọn câu đúng:', audio: 'What a good idea!', answer: 'What a good idea! (/ˈwʌdə ɡʊd‿aɪˈdiːə/)', options: ['What a good idea! (/ˈwʌdə ɡʊd‿aɪˈdiːə/)', 'Water is a good idea!'], hint: 'Flap T + Nối âm: "What a" đọc lướt như "wa-da", "good idea" nối /d‿aɪ/.' }
];
