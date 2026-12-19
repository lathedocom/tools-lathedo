// ==========================================
// 2. KHO CÂU MẪU THEO ĐỦ 8 CHƯƠNG PHÁT ÂM GIỌNG MỸ
// ==========================================
const SAMPLE_CATEGORIES = [
  {
    id: 's1', icon: 'graphic_eq', title: 'Nguyên âm (17)',
    items: [
      { text: 'Please leave the green sheet on the seat.', ipa: '/pliːz liːv ðə ɡɹiːn ʃiːt‿ɑːn ðə siːt ↘/', tone: 'Xuống giọng ↘', link: 'sheet‿on', focus: 'Căng khóe miệng /iː/' },
      { text: 'Tim is sitting in the big ship.', ipa: '/tɪm‿ɪz ˈsɪdɪŋ‿ɪn ðə bɪɡ ʃɪp ↘/', tone: 'Xuống giọng ↘', link: 'Tim‿is, sitting‿in', focus: 'Thả lỏng cơ mặt /ɪ/' },
      { text: 'The black cat sat on a flat mat.', ipa: '/ðə blæk kæt sæt‿ɑːn‿ə flæt mæt ↘/', tone: 'Xuống giọng ↘', link: 'sat‿on‿a', focus: 'Hạ hàm sâu /æ/' },
      { text: 'James made a great cake today.', ipa: '/dʒeɪmz meɪd‿ə ɡɹeɪt keɪk təˈdeɪ ↘/', tone: 'Xuống giọng ↘', link: 'made‿a', focus: 'Nguyên âm đôi /eɪ/' },
      { text: 'Go home and close the window slowly.', ipa: '/ɡoʊ hoʊm‿ən kloʊz ðə ˈwɪndoʊ ˈsloʊli ↘/', tone: 'Xuống giọng ↘', link: 'home‿and', focus: 'Trượt tròn môi /oʊ/' },
      { text: 'The early bird learns to work first.', ipa: '/ði‿ʲˈɝːli bɝːd lɝːnz tə wɝːk fɝːst ↘/', tone: 'Xuống giọng ↘', link: 'The‿ʲearly', focus: 'Cong lưỡi Mỹ /ɝː/' }
    ]
  },
  {
    id: 's2', icon: 'auto_stories', title: 'Chi tiết nguyên âm',
    items: [
      { text: 'My brother got a cold phone.', ipa: '/maɪ ˈbɹʌðɚ ɡɑːd‿ə koʊld foʊn ↘/', tone: 'Xuống giọng ↘', link: 'got‿a', focus: '3 cách đọc chữ o (/ʌ, ɑː, oʊ/)' },
      { text: 'The cute student enjoys new music.', ipa: '/ðə kjuːt ˈstuːdənt‿ɪnˈdʒɔɪz nuː ˈmjuːzɪk ↘/', tone: 'Xuống giọng ↘', link: 'student‿enjoys', focus: 'Phân biệt /uː/ vs. /juː/' },
      { text: 'We had a clear view of the bear near the car.', ipa: '/wi hæd‿ə klɪɹ vjuː‿ʷəv ðə bɛɹ nɪɹ ðə kɑːɹ ↘/', tone: 'Xuống giọng ↘', link: 'had‿a, view‿ʷof', focus: 'Vowels + /r/ (/ɪɹ, ɛɹ, ɑːɹ/)' },
      { text: 'I am sure the tour takes more than an hour.', ipa: '/aɪm ʃʊɹ ðə tʊɹ teɪks mɔːɹ ðən‿ən‿ˈaʊɚ ↘/', tone: 'Xuống giọng ↘', link: 'than‿an‿hour', focus: 'Vowels + /r/ (/ʊɹ, ɔːɹ, aʊɚ/)' },
      { text: 'I cut the cat\'s coat on the hot cot.', ipa: '/aɪ kʌt ðə kæts koʊt‿ɑːn ðə hɑːt kɑːt ↘/', tone: 'Xuống giọng ↘', link: 'coat‿on', focus: 'Chuỗi /ʌ, æ, oʊ, ɑː/' }
    ]
  },
  {
    id: 's3', icon: 'record_voice_over', title: 'Phụ âm Mỹ',
    items: [
      { text: 'Open your eyes and buy some ice.', ipa: '/ˈoʊpən jʊɹ‿aːɪz‿ən baɪ sʌm‿aɪs ↘/', tone: 'Xuống giọng ↘', link: 'your‿eyes‿and', focus: 'Độ dài nguyên âm: eyes (dài) vs. ice (ngắn)' },
      { text: 'I think thirty-three athletes are healthy.', ipa: '/aɪ θɪŋk ˈθɝːdi θɹiː ˈæθliːts‿ɑːɹ ˈhɛlθi ↘/', tone: 'Xuống giọng ↘', link: 'athletes‿are', focus: 'Thè lưỡi vô thanh /θ/' },
      { text: 'My mother and father like this weather.', ipa: '/maɪ ˈmʌðɚ‿ən ˈfɑːðɚ laɪk ðɪs ˈwɛðɚ ↘/', tone: 'Xuống giọng ↘', link: 'mother‿and', focus: 'Thè lưỡi rung cổ /ð/' },
      { text: 'We walked west in the warm weather.', ipa: '/wi wɔːkt wɛst‿ɪn ðə wɔːɹm ˈwɛðɚ ↘/', tone: 'Xuống giọng ↘', link: 'west‿in', focus: 'Chu tròn môi /w/ vs. /v/' },
      { text: 'The singer is singing a long song this morning.', ipa: '/ðə ˈsɪŋɚ‿ɪz ˈsɪŋɪŋ‿ə lɔːŋ sɔːŋ ðɪs ˈmɔːɹnɪŋ ↘/', tone: 'Xuống giọng ↘', link: 'singer‿is, singing‿a', focus: 'Âm mũi /ŋ/ không bật /ɡ/' }
    ]
  },
  {
    id: 's4', icon: 'bolt', title: 'Biến âm & Đuôi từ',
    items: [
      { text: 'Water is better than coffee in the city.', ipa: '/ˈwɔːdɚ‿ɪz ˈbɛdɚ ðən ˈkɔːfi‿ʲɪn ðə ˈsɪdi ↘/', tone: 'Xuống giọng ↘', link: 'Water‿is, coffee‿ʲin', focus: 'Flap T (water, better, city)' },
      { text: 'Try to drive the train on the street.', ipa: '/tʃɹaɪ tə dʒɹaɪv ðə tʃɹeɪn‿ɑːn ðə stʃɹiːt ↘/', tone: 'Xuống giọng ↘', link: 'train‿on', focus: 'Cụm tr (/tʃɹ/) & dr (/dʒɹ/)' },
      { text: 'She worked hard, washed the car, and called me.', ipa: '/ʃi wɝːkt hɑːɹd ↗, wɑːʃt ðə kɑːɹ ↗, ən kɔːld miː ↘/', tone: 'Lên ↗, Lên ↗, Xuống ↘', link: 'Liệt kê 3 hành động', focus: 'Đuôi -ed (/t/ & /d/)' },
      { text: 'She washes dishes and puts books in boxes.', ipa: '/ʃi ˈwɑːʃɪz ˈdɪʃɪz‿ən pʊts bʊks‿ɪn ˈbɑːksɪz ↘/', tone: 'Xuống giọng ↘', link: 'dishes‿and, books‿in', focus: 'Đuôi -es (/ɪz/) & -s (/s/)' },
      { text: 'She asks for three lists on the desks.', ipa: '/ʃi‿ʲæsks fɚ θɹiː lɪsts‿ɑːn ðə dɛsks ↘/', tone: 'Xuống giọng ↘', link: 'She‿ʲasks, lists‿on', focus: 'Cụm phụ âm cuối (-sks, -sts)' }
    ]
  },
  {
    id: 's5', icon: 'equalizer', title: 'Trọng âm từ',
    items: [
      { text: 'I want to present a birthday present.', ipa: '/aɪ ˈwɑːnə pɹɪˈzɛnt‿ə ˈbɝːθdeɪ ˈpɹɛzənt ↘/', tone: 'Xuống giọng ↘', link: 'present‿a', focus: 'Động từ preSENT vs. Danh từ PREsent' },
      { text: 'The graduate will graduate in June.', ipa: '/ðə ˈɡɹædʒuət wɪl ˈɡɹædʒueɪt‿ɪn dʒuːn ↘/', tone: 'Xuống giọng ↘', link: 'graduate‿in', focus: 'Đuôi -ate: /ət/ (n) vs. /eɪt/ (v)' },
      { text: 'We ate sweet dessert in the hot desert.', ipa: '/wi‿ʲeɪt swiːt dɪˈzɝːt‿ɪn ðə hɑːt ˈdɛzɚt ↘/', tone: 'Xuống giọng ↘', link: 'dessert‿in', focus: 'desSERT (tráng miệng) vs. DEsert (sa mạc)' },
      { text: 'The Vietnamese engineer loves photography.', ipa: '/ðə ˌvjɛtnəˈmiːz ˌɛndʒəˈnɪɹ lʌvz fəˈtɑːɡɹəfi ↘/', tone: 'Xuống giọng ↘', link: 'Trọng âm hậu tố', focus: 'Hậu tố -ese, -eer & dịch chuyển trọng âm' }
    ]
  },
  {
    id: 's6', icon: 'record_voice_over', title: 'Trọng âm câu',
    items: [
      { text: 'He ate a hot dog near the White House.', ipa: '/hi‿ʲeɪd‿ə ˈhɑːt dɔːɡ nɪɹ ðə ˈwaɪt haʊs ↘/', tone: 'Xuống giọng ↘', link: 'he‿ʲate‿a', focus: 'Danh từ ghép nhấn từ 1 (HOT dog, WHITE House)' },
      { text: 'I work out every morning for a great workout.', ipa: '/aɪ wɝːk ˈaʊt‿ˈɛvɹi ˈmɔːɹnɪŋ fɚ‿ə ɡɹeɪt ˈwɝːkaʊt ↘/', tone: 'Xuống giọng ↘', link: 'out‿every', focus: 'Phrasal verb (work OUT) vs. Danh từ (WORKout)' },
      { text: 'I wanted a RED car, not a BLUE car.', ipa: '/aɪ ˈwɑːntɪd‿ə ˈɹɛd kɑːɹ ↗, nɑːd‿ə ˈbluː kɑːɹ ↘/', tone: 'Lên ↗, Xuống ↘', link: 'wanted‿a, not‿a', focus: 'Trọng âm tương phản (Contrastive Stress)' },
      { text: 'Call her and tell him to give them the book.', ipa: '/ˈkɔːl‿ɚ‿ən ˈtɛl‿ɪm tə ˈɡɪv‿əm ðə bʊk ↘/', tone: 'Xuống giọng ↘', link: 'Call‿\'er, tell‿\'im, give‿\'em', focus: 'Giảm âm đại từ (Reducing Pronouns)' }
    ]
  },
  {
    id: 's7', icon: 'trending_up', title: 'Ngữ điệu',
    items: [
      { text: 'What is your name and where do you live?', ipa: '/wʌt‿ɪz jʊɹ neɪm‿ən wɛɹ də ju lɪv ↘/', tone: 'Xuống giọng ↘ (WH-)', link: 'What‿is, name‿and', focus: 'Câu hỏi WH- xuống giọng cuối' },
      { text: 'Do you like hot coffee or cold tea?', ipa: '/də ju laɪk hɑːt ˈkɔːfi ↗ ɔːɹ koʊld tiː ↘/', tone: 'Lên ↗ / Xuống ↘', link: 'Lựa chọn với "or"', focus: 'Câu hỏi lựa chọn (Expressing Choices)' },
      { text: 'Actually, when I got home, it was raining.', ipa: '/ˈæktʃuəli ↗, wɛn‿aɪ ɡɑːt hoʊm ↗, ɪt wəz ˈɹeɪnɪŋ ↘/', tone: 'Lên nhẹ ↗ → Xuống ↘', link: 'when‿I', focus: 'Từ dẫn mở đầu & Ý chưa kết thúc' },
      { text: 'I bought apples, bananas, and milk.', ipa: '/aɪ bɔːt‿ˈæpəlz ↗, bəˈnænəz ↗, ən mɪlk ↘/', tone: 'Lên ↗, Lên ↗, Xuống ↘', link: 'bought‿apples', focus: 'Ngữ điệu liệt kê' }
    ]
  },
  {
    id: 's8', icon: 'link', title: 'Nói như người Mỹ',
    items: [
      { text: 'Pick it up and turn off the light.', ipa: '/pɪk‿ɪd‿ʌp‿ən tɝːn‿ɔːf ðə laɪt ↘/', tone: 'Xuống giọng ↘', link: 'Pick‿it‿up‿and, turn‿off', focus: 'Nối âm C‿V liên hoàn' },
      { text: 'That big dog kept barking at the bus stop.', ipa: '/ðæt̚‿bɪɡ̚‿dɔːɡ kɛpt̚‿ˈbɑːɹkɪŋ‿æt ðə bʌs‿stɑːp ↘/', tone: 'Xuống giọng ↘', link: 'Nối Stop + C‿C', focus: 'Linking Two Consonants' },
      { text: 'I would\'ve called you if I\'d known.', ipa: '/aɪ ˈwʊdəv ˈkɔːldʒu‿ʷɪf aɪd noʊn ↘/', tone: 'Xuống giọng ↘', link: 'called‿you, you‿ʷif', focus: 'Contractions & Điều kiện rút gọn' },
      { text: 'I\'m gonna go out and see it today.', ipa: '/aɪm ˈɡʌnə ɡoʊ‿ʷaʊd‿ən siː‿ʲɪt təˈdeɪ ↘/', tone: 'Xuống giọng ↘', link: 'go‿ʷout, see‿ʲit', focus: 'Casual Speech (gonna) + V‿V' }
    ]
  }
];

const FREE_QUICK_EXAMPLES = [
  'What is your name?',
  'Would you like coffee or tea?',
  'Do you want to pick it up right now?',
  'Water is better than coffee in the city.',
  'Actually, I bought apples, bananas, and milk.'
];

// ==========================================
// 4. NGÂN HÀNG LUYỆN TAI 6 CHỦ ĐỀ CHUYÊN SÂU (MỞ RỘNG TOÀN BỘ 8 CHƯƠNG)
// ==========================================
const DRILL_CATEGORIES = [
  { id: 'all', icon: 'apps', title: 'Tất cả' },
  { id: 'vowels', icon: 'graphic_eq', title: 'Nguyên âm & +R' },
  { id: 'consonants', icon: 'record_voice_over', title: 'Phụ âm & Độ dài' },
  { id: 'endings', icon: 'spellcheck', title: 'Đuôi -ED / -S' },
  { id: 'stress', icon: 'equalizer', title: 'Trọng âm từ/câu' },
  { id: 'intonation', icon: 'trending_up', title: 'Ngữ điệu' },
  { id: 'linking', icon: 'link', title: 'Nối âm & Casual' }
];

const DRILL_BANK = [
  { cat: 'vowels', label: 'Nguyên âm & +R', prompt: 'Nghe và chọn đúng từ:', audio: 'sheep', answer: 'sheep /ʃiːp/', options: ['sheep /ʃiːp/', 'ship /ʃɪp/'], hint: 'Căng khóe miệng /iː/ (sheep) vs. Thả lỏng cơ mặt /ɪ/ (ship).' },
  { cat: 'vowels', label: 'Nguyên âm & +R', prompt: 'Nghe và chọn đúng từ:', audio: 'bad', answer: 'bad /bæd/', options: ['bed /bɛd/', 'bad /bæd/'], hint: 'Âm /æ/ hạ hàm sâu và mở rộng miệng hơn /ɛ/.' },
  { cat: 'vowels', label: 'Nguyên âm & +R', prompt: 'Nghe và chọn đúng từ:', audio: 'full', answer: 'full /fʊl/', options: ['full /fʊl/', 'fool /fuːl/'], hint: 'Âm /ʊ/ thả lỏng môi vs. /uː/ chu môi tròn căng.' },
  { cat: 'vowels', label: 'Nguyên âm & +R', prompt: 'Nghe và chọn đúng từ:', audio: 'cup', answer: 'cup /kʌp/', options: ['cop /kɑːp/', 'cup /kʌp/'], hint: 'Âm /ʌ/ ngắn ở trung tâm vs. /ɑː/ mở rộng hàm sâu.' },
  { cat: 'vowels', label: 'Nguyên âm & +R', prompt: 'Nghe và chọn đúng từ (Vowels + /r/):', audio: 'beer', answer: 'beer /bɪɹ/', options: ['beer /bɪɹ/', 'bear /bɛɹ/'], hint: 'beer bắt đầu ở /ɪ/ nâng lưỡi cao hơn bear (/ɛ/).' },
  { cat: 'vowels', label: 'Nguyên âm & +R', prompt: 'Nghe và chọn đúng từ (Vowels + /r/):', audio: 'bear', answer: 'bear /bɛɹ/', options: ['beer /bɪɹ/', 'bear /bɛɹ/'], hint: 'bear mở hàm ở /ɛ/ rồi cuộn lưỡi /ɹ/.' },
  { cat: 'vowels', label: 'Nguyên âm & +R', prompt: 'Nghe và chọn đúng từ (/uː/ vs. /juː/):', audio: 'feud', answer: 'feud /fjuːd/', options: ['food /fuːd/', 'feud /fjuːd/'], hint: 'feud có âm trượt /j/ rõ ràng trước /uː/.' },
  { cat: 'vowels', label: 'Nguyên âm & +R', prompt: 'Nghe và chọn đúng từ:', audio: 'work', answer: 'work /wɝːk/', options: ['work /wɝːk/', 'walk /wɔːk/'], hint: 'Âm /ɝː/ cuộn lưỡi Mỹ rõ rệt vs. /ɔː/ tròn môi không cong lưỡi.' },

  { cat: 'consonants', label: 'Phụ âm & Độ dài', prompt: 'Nghe và chọn đúng từ:', audio: 'thank', answer: 'thank /θæŋk/', options: ['thank /θæŋk/', 'tank /tæŋk/'], hint: 'Âm /θ/ thổi gió đầu lưỡi giữa hai răng vs. /t/ bật hơi sau răng.' },
  { cat: 'consonants', label: 'Phụ âm & Độ dài', prompt: 'Nghe và chọn đúng từ:', audio: 'they', answer: 'they /ðeɪ/', options: ['they /ðeɪ/', 'day /deɪ/'], hint: 'Âm /ð/ đầu lưỡi giữa hai răng rung cổ vs. /d/ lưỡi chạm gờ lợi.' },
  { cat: 'consonants', label: 'Phụ âm & Độ dài', prompt: 'Nghe và chọn đúng từ (/w/ vs. /v/):', audio: 'west', answer: 'west /wɛst/', options: ['west /wɛst/', 'vest /vɛst/'], hint: 'west chu tròn môi /w/, còn vest răng trên chạm môi dưới /v/.' },
  { cat: 'consonants', label: 'Phụ âm & Độ dài', prompt: 'Nghe và chọn đúng từ (/b/ vs. /v/):', audio: 'vest', answer: 'vest /vɛst/', options: ['best /bɛst/', 'vest /vɛst/'], hint: 'vest là âm kéo dài răng-môi /v/, còn best mím 2 môi bật /b/.' },
  { cat: 'consonants', label: 'Phụ âm & Độ dài', prompt: 'Nghe và chọn đúng từ (Âm mũi /ŋ/):', audio: 'thing', answer: 'thing /θɪŋ/', options: ['thin /θɪn/', 'thing /θɪŋ/'], hint: 'thing kết thúc bằng âm mũi vòm mềm /ŋ/ (không chạm đầu lưỡi lên lợi).' },
  { cat: 'consonants', label: 'Phụ âm & Độ dài', prompt: 'Nghe độ dài nguyên âm và chọn đúng từ:', audio: 'bag', answer: 'bag /bæːɡ/ (nguyên âm dài)', options: ['back /bæk/ (nguyên âm ngắn)', 'bag /bæːɡ/ (nguyên âm dài)'], hint: 'Nguyên âm trước phụ âm hữu thanh /ɡ/ kéo dài hơn trước vô thanh /k/.' },
  { cat: 'consonants', label: 'Phụ âm & Độ dài', prompt: 'Nghe và chọn đúng từ (cụm tr / dr):', audio: 'train', answer: 'train /tʃɹeɪn/', options: ['train /tʃɹeɪn/', 'drain /dʒɹeɪn/'], hint: 'train bật vô thanh /tʃɹ/, còn drain rung cổ /dʒɹ/.' },

  { cat: 'endings', label: 'Đuôi -ED / -S', prompt: 'Nghe từ và chọn cách phát âm ĐUÔI -ED đúng:', audio: 'worked', answer: 'Đuôi /t/ — worked /wɝːkt/', options: ['Đuôi /t/ — worked /wɝːkt/', 'Đuôi /ɪd/ — /ˈwɝːkɪd/', 'Đuôi /d/ — /wɝːkd/'], hint: 'work kết thúc bằng âm vô thanh /k/ → đuôi -ed đọc gọn thành /t/.' },
  { cat: 'endings', label: 'Đuôi -ED / -S', prompt: 'Nghe từ và chọn cách phát âm ĐUÔI -ED đúng:', audio: 'wanted', answer: 'Đuôi /ɪd/ — wanted /ˈwɑːntɪd/', options: ['Đuôi /ɪd/ — wanted /ˈwɑːntɪd/', 'Đuôi /t/ — /wɑːntt/', 'Đuôi /d/ — /wɑːntd/'], hint: 'want kết thúc bằng /t/ → đuôi -ed đọc thêm 1 âm tiết /ɪd/.' },
  { cat: 'endings', label: 'Đuôi -ED / -S', prompt: 'Nghe từ và chọn cách phát âm ĐUÔI -ED đúng:', audio: 'called', answer: 'Đuôi /d/ — called /kɔːld/', options: ['Đuôi /d/ — called /kɔːld/', 'Đuôi /t/ — /kɔːlt/', 'Đuôi /ɪd/ — /ˈkɔːlɪd/'], hint: 'call kết thúc bằng âm hữu thanh /l/ → đuôi -ed đọc gọn thành /d/.' },
  { cat: 'endings', label: 'Đuôi -ED / -S', prompt: 'Nghe từ và chọn cách phát âm ĐUÔI -S/-ES đúng:', audio: 'watches', answer: 'Đuôi /ɪz/ — watches /ˈwɑːtʃɪz/', options: ['Đuôi /ɪz/ — watches /ˈwɑːtʃɪz/', 'Đuôi /s/ — /wɑːtʃs/', 'Đuôi /z/ — /wɑːtʃz/'], hint: 'watch kết thúc bằng âm xuýt /tʃ/ → thêm 1 âm tiết /ɪz/.' },
  { cat: 'endings', label: 'Đuôi -ED / -S', prompt: 'Nghe từ và chọn cách phát âm ĐUÔI -S/-ES đúng:', audio: 'books', answer: 'Đuôi /s/ — books /bʊks/', options: ['Đuôi /s/ — books /bʊks/', 'Đuôi /z/ — /bʊkz/', 'Đuôi /ɪz/ — /ˈbʊkɪz/'], hint: 'book kết thúc bằng âm vô thanh /k/ → đuôi -s đọc là /s/.' },
  { cat: 'endings', label: 'Đuôi -ED / -S', prompt: 'Nghe từ và chọn cách phát âm ĐUÔI -S/-ES đúng:', audio: 'dogs', answer: 'Đuôi /z/ — dogs /dɔːɡz/', options: ['Đuôi /z/ — dogs /dɔːɡz/', 'Đuôi /s/ — /dɔːɡs/', 'Đuôi /ɪz/ — /ˈdɔːɡɪz/'], hint: 'dog kết thúc bằng âm hữu thanh /ɡ/ → đuôi -s đọc rung thành /z/.' },

  { cat: 'stress', label: 'Trọng âm từ/câu', prompt: 'Nghe từ và chọn đúng âm tiết được NHẤN TRỌNG ÂM:', audio: 'photography', answer: 'pho-TO-gra-phy (/fəˈtɑːɡɹəfi/)', options: ['PHO-to-gra-phy (âm 1)', 'pho-TO-gra-phy (/fəˈtɑːɡɹəfi/)', 'pho-to-GRA-phy (âm 3)'], hint: 'Nhấn mạnh và cao ở âm tiết 2 (TO), các âm khác giảm thành /ə/.' },
  { cat: 'stress', label: 'Trọng âm từ/câu', prompt: 'Nghe từ và chọn đúng nghĩa theo vị trí trọng âm:', audio: 'dessert', answer: 'desSERT /dɪˈzɝːt/ (Món tráng miệng)', options: ['DEsert /ˈdɛzɚt/ (Sa mạc)', 'desSERT /dɪˈzɝːt/ (Món tráng miệng)'], hint: 'Trọng âm rơi vào âm tiết 2 (SERT) là món tráng miệng.' },
  { cat: 'stress', label: 'Trọng âm từ/câu', prompt: 'Nghe từ và chọn đúng vị trí trọng âm:', audio: 'information', answer: 'in-for-MA-tion (/ˌɪnfɚˈmeɪʃən/)', options: ['IN-for-ma-tion (âm 1)', 'in-FOR-ma-tion (âm 2)', 'in-for-MA-tion (/ˌɪnfɚˈmeɪʃən/)'], hint: 'Từ kết thúc bằng -tion luôn nhấn ngay âm tiết đứng trước nó (MA).' },
  { cat: 'stress', label: 'Trọng âm từ/câu', prompt: 'Nghe số đếm và chọn đúng số:', audio: 'thirteen', answer: 'thirTEEN (13 — nhấn âm cuối)', options: ['thirTEEN (13 — nhấn âm cuối)', 'THIRty (30 — nhấn âm đầu)'], hint: 'Số đuôi -teen nhấn mạnh ở âm cuối; số hàng chục -ty nhấn âm đầu.' },
  { cat: 'stress', label: 'Trọng âm từ/câu', prompt: 'Nghe danh từ ghép và xác định quy tắc nhấn:', audio: 'blackboard', answer: 'BLACKboard (Danh từ ghép — nhấn từ 1)', options: ['BLACKboard (Danh từ ghép — nhấn từ 1)', 'black BOARD (Tính từ + Danh từ — nhấn từ 2)'], hint: 'Danh từ ghép luôn nhấn mạnh ở thành tố đầu tiên (BLACKboard).' },

  { cat: 'intonation', label: 'Ngữ điệu', prompt: 'Nghe câu và xác định hướng ngữ điệu cuối câu:', audio: 'Do you like hot coffee?', answer: 'Lên giọng ↗ (Câu hỏi Yes/No)', options: ['Lên giọng ↗ (Câu hỏi Yes/No)', 'Xuống giọng ↘ (Câu hỏi WH- / Trần thuật)'], hint: '"Do you like hot coffee?" là câu hỏi Yes/No → Lên giọng ↗ ở từ cuối.' },
  { cat: 'intonation', label: 'Ngữ điệu', prompt: 'Nghe câu và xác định hướng ngữ điệu cuối câu:', audio: 'What is your name?', answer: 'Xuống giọng ↘ (Câu hỏi WH-)', options: ['Lên giọng ↗ (Câu hỏi Yes/No)', 'Xuống giọng ↘ (Câu hỏi WH-)'], hint: '"What is your name?" là câu hỏi WH- → Xuống giọng ↘ tự nhiên ở "name".' },
  { cat: 'intonation', label: 'Ngữ điệu', prompt: 'Nghe câu hỏi lựa chọn và chọn mẫu ngữ điệu đúng:', audio: 'Would you like coffee or tea?', answer: 'Lên giọng ở "coffee ↗", Xuống giọng ở "tea ↘"', options: ['Lên giọng ở "coffee ↗", Xuống giọng ở "tea ↘"', 'Xuống giọng cả hai từ'], hint: 'Câu hỏi lựa chọn với "or": Lên giọng trước "or", xuống giọng ở lựa chọn cuối.' },
  { cat: 'intonation', label: 'Ngữ điệu', prompt: 'Nghe câu và xác định hướng ngữ điệu cuối câu:', audio: 'Are you ready to start now?', answer: 'Lên giọng ↗ (Câu hỏi Yes/No)', options: ['Lên giọng ↗ (Câu hỏi Yes/No)', 'Xuống giọng ↘ (Câu hỏi WH-)'], hint: 'Câu hỏi bắt đầu bằng "Are you..." là câu hỏi Yes/No → Lên giọng ↗.' },

  { cat: 'linking', label: 'Nối âm & Casual', prompt: 'Nghe cụm nối âm tự nhiên và chọn câu đúng:', audio: 'Pick it up right away.', answer: 'Pick it up right away. (/pɪk‿ɪd‿ʌp/)', options: ['Pick it up right away. (/pɪk‿ɪd‿ʌp/)', 'Pack a cup right away.'], hint: 'Phụ âm nối nguyên âm: "Pick it up" đọc liền như "pi-ki-dup".' },
  { cat: 'linking', label: 'Nối âm & Casual', prompt: 'Nghe cụm đồng hóa âm và chọn câu đúng:', audio: 'Nice to meet you!', answer: 'Nice to meet you! (/naɪs tə ˈmiːtʃu/)', options: ['Nice to meet you! (/naɪs tə ˈmiːtʃu/)', 'Nice to beat you!'], hint: 'Đồng hóa âm t + y → /tʃ/ ("mee-chu").' },
  { cat: 'linking', label: 'Nối âm & Casual', prompt: 'Nghe dạng điều kiện rút gọn và chọn câu đúng:', audio: 'I would have called you.', answer: 'I would\'ve called you. (/ˈwʊdəv/)', options: ['I would\'ve called you. (/ˈwʊdəv/)', 'I won\'t call you.'], hint: 'would have rút gọn thành would\'ve đọc lướt là /ˈwʊdəv/.' },
  { cat: 'linking', label: 'Nối âm & Casual', prompt: 'Nghe cụm văn nói tự nhiên và chọn câu đúng:', audio: 'What a good idea!', answer: 'What a good idea! (/ˈwʌdə ɡʊd‿aɪˈdiːə/)', options: ['What a good idea! (/ˈwʌdə ɡʊd‿aɪˈdiːə/)', 'Water is a good idea!'], hint: 'Flap T + Nối âm: "What a" đọc lướt như "wa-da".' }
];
