// ==========================================
// 1. DỮ LIỆU LỘ TRÌNH 7 CHƯƠNG
// ==========================================
const SPELLING_PATTERNS = {"/iː/": [{"pat": "ee", "ex": ["see", "green", "meet", "sheep"]}, {"pat": "ea", "ex": ["eat", "beach", "speak", "leave"]}, {"pat": "e + C + e", "ex": ["these", "scene", "complete"]}, {"pat": "ie / ei", "ex": ["piece", "believe", "receive"]}, {"pat": "-ique", "ex": ["unique", "technique", "boutique"]}, {"pat": "i (từ mượn)", "ex": ["police", "pizza", "machine"]}, {"pat": "-y / -ey", "ex": ["happy", "busy", "key", "money"]}, {"pat": "e (âm tiết mở)", "ex": ["he", "she", "we", "me"]}], "/ɪ/": [{"pat": "i", "ex": ["sit", "big", "ship", "live"]}, {"pat": "y (giữa từ)", "ex": ["gym", "system", "rhythm"]}, {"pat": "ui", "ex": ["build", "guitar", "quick"]}, {"pat": "u / o / e (đặc biệt)", "ex": ["busy", "women", "pretty", "English"]}], "/ɛ/": [{"pat": "e", "ex": ["bed", "red", "check", "better"]}, {"pat": "ea (ngắn)", "ex": ["bread", "head", "weather", "ready"]}, {"pat": "ai / ay / a", "ex": ["said", "says", "any", "many", "again"]}, {"pat": "ie", "ex": ["friend"]}], "/æ/": [{"pat": "a", "ex": ["cat", "black", "apple", "happy", "family"]}, {"pat": "au (hiếm)", "ex": ["laugh", "aunt"]}], "/ɑː/": [{"pat": "o", "ex": ["hot", "stop", "job", "doctor", "problem"]}, {"pat": "a", "ex": ["father", "watch", "want"]}, {"pat": "al", "ex": ["calm", "palm"]}], "/ɔː/": [{"pat": "aw", "ex": ["law", "saw", "draw"]}, {"pat": "au / augh", "ex": ["caught", "daughter", "autumn"]}, {"pat": "al / all", "ex": ["call", "talk", "walk", "small", "always"]}, {"pat": "ough", "ex": ["bought", "thought", "brought"]}, {"pat": "o (trước g/f/ng)", "ex": ["dog", "coffee", "long", "water"]}], "/ʌ/": [{"pat": "u", "ex": ["cup", "sun", "bus", "luck", "run"]}, {"pat": "o", "ex": ["love", "money", "mother", "brother", "come"]}, {"pat": "ou", "ex": ["country", "young", "enough", "touch"]}, {"pat": "oo (hiếm)", "ex": ["blood", "flood"]}], "/ə/": [{"pat": "a (không nhấn)", "ex": ["about", "banana", "sofa", "away"]}, {"pat": "e (không nhấn)", "ex": ["problem", "open", "system"]}, {"pat": "o (không nhấn)", "ex": ["today", "police", "memory"]}, {"pat": "u (không nhấn)", "ex": ["support", "supply", "focus"]}, {"pat": "i (không nhấn)", "ex": ["family", "pencil", "possible"]}], "/ɝː/": [{"pat": "ir", "ex": ["bird", "first", "girl", "shirt"]}, {"pat": "ur", "ex": ["turn", "nurse", "purple", "hurt"]}, {"pat": "er (nhấn)", "ex": ["her", "person", "term", "serve"]}, {"pat": "ear + C", "ex": ["learn", "early", "heard", "earth"]}, {"pat": "wor-", "ex": ["work", "world", "word", "worry"]}], "/ɚ/": [{"pat": "-er", "ex": ["teacher", "water", "mother", "paper"]}, {"pat": "-or", "ex": ["doctor", "actor", "color"]}, {"pat": "-ar", "ex": ["dollar", "sugar", "grammar"]}, {"pat": "-ure", "ex": ["picture", "future", "nature"]}], "/ʊ/": [{"pat": "oo (ngắn)", "ex": ["book", "good", "look", "foot", "cook"]}, {"pat": "u", "ex": ["put", "push", "full", "sugar", "pull"]}, {"pat": "oul", "ex": ["could", "should", "would"]}, {"pat": "o (hiếm)", "ex": ["woman", "wolf"]}], "/uː/": [{"pat": "oo (dài)", "ex": ["food", "school", "cool", "moon"]}, {"pat": "u + C + e", "ex": ["rule", "June", "tune", "cute"]}, {"pat": "ue / ui", "ex": ["blue", "true", "fruit", "juice", "suit"]}, {"pat": "ew", "ex": ["new", "knew", "flew"]}, {"pat": "ou", "ex": ["group", "soup", "you"]}, {"pat": "o", "ex": ["do", "to", "move", "who"]}], "/eɪ/": [{"pat": "a + C + e", "ex": ["name", "make", "place", "late", "cake"]}, {"pat": "ai", "ex": ["rain", "wait", "train", "pain"]}, {"pat": "ay", "ex": ["day", "play", "say", "today"]}, {"pat": "ea (đặc biệt)", "ex": ["great", "break", "steak"]}, {"pat": "ei / ey", "ex": ["eight", "weight", "they", "obey"]}], "/oʊ/": [{"pat": "o + C + e", "ex": ["home", "phone", "close", "note"]}, {"pat": "oa", "ex": ["boat", "coat", "road", "soap"]}, {"pat": "ow", "ex": ["know", "show", "slow", "window"]}, {"pat": "o (cuối / trước ld)", "ex": ["go", "no", "so", "cold", "old"]}, {"pat": "oe", "ex": ["toe", "goes"]}], "/aɪ/": [{"pat": "i + C + e", "ex": ["time", "like", "smile", "drive", "nice"]}, {"pat": "igh", "ex": ["night", "right", "light", "high"]}, {"pat": "y / uy", "ex": ["my", "try", "fly", "buy"]}, {"pat": "ie", "ex": ["pie", "tie", "lie"]}, {"pat": "i (trước nd/ld)", "ex": ["find", "mind", "child"]}], "/aʊ/": [{"pat": "ou", "ex": ["out", "house", "sound", "around", "cloud"]}, {"pat": "ow", "ex": ["now", "down", "town", "flower", "how"]}], "/ɔɪ/": [{"pat": "oi", "ex": ["voice", "choice", "noise", "point", "oil"]}, {"pat": "oy", "ex": ["boy", "enjoy", "toy", "joyful"]}], "/θ/": [{"pat": "th (đầu từ nội dung)", "ex": ["think", "three", "thank", "thick"]}, {"pat": "th (cuối từ)", "ex": ["mouth", "month", "both", "earth"]}, {"pat": "th (giữa từ)", "ex": ["healthy", "nothing", "athlete"]}], "/ð/": [{"pat": "th (từ chức năng)", "ex": ["the", "this", "that", "they", "there"]}, {"pat": "th (giữa 2 nguyên âm)", "ex": ["mother", "father", "weather", "together"]}, {"pat": "-the (cuối từ)", "ex": ["breathe", "bathe", "smooth"]}], "/ɹ/": [{"pat": "r", "ex": ["red", "right", "around", "car"]}, {"pat": "rr", "ex": ["sorry", "carry", "tomorrow"]}, {"pat": "wr- (w câm)", "ex": ["write", "wrong", "wrap"]}], "/l/": [{"pat": "l (đầu từ)", "ex": ["light", "love", "look", "late"]}, {"pat": "ll", "ex": ["call", "small", "tell", "bell"]}, {"pat": "-le / -al", "ex": ["table", "people", "little", "local"]}], "/p/": [{"pat": "p", "ex": ["pen", "paper", "stop", "cup"]}, {"pat": "pp", "ex": ["apple", "happy", "happen"]}], "/t/": [{"pat": "t", "ex": ["time", "table", "take", "today"]}, {"pat": "tt", "ex": ["better", "matter", "bottle"]}, {"pat": "-ed (sau vô thanh)", "ex": ["worked", "stopped", "washed"]}], "/k/": [{"pat": "k", "ex": ["key", "book", "work", "kitchen"]}, {"pat": "c (trước a/o/u)", "ex": ["cat", "coffee", "cold", "cup"]}, {"pat": "ck", "ex": ["black", "check", "clock", "back"]}, {"pat": "ch (gốc Hy Lạp)", "ex": ["school", "stomach", "headache"]}, {"pat": "qu (/kw/)", "ex": ["question", "quick", "quite"]}], "/f/": [{"pat": "f", "ex": ["five", "life", "safe", "find"]}, {"pat": "ff", "ex": ["coffee", "office", "off"]}, {"pat": "ph", "ex": ["phone", "photo", "elephant"]}, {"pat": "gh (cuối từ)", "ex": ["laugh", "enough", "tough"]}], "/v/": [{"pat": "v", "ex": ["very", "voice", "travel", "never"]}, {"pat": "-ve", "ex": ["have", "love", "five", "leave"]}, {"pat": "f (đặc biệt)", "ex": ["of"]}], "/s/": [{"pat": "s", "ex": ["sun", "sit", "bus", "stop"]}, {"pat": "ss", "ex": ["class", "glass", "miss"]}, {"pat": "c (trước e/i/y)", "ex": ["city", "nice", "center", "face"]}, {"pat": "sc", "ex": ["science", "scene"]}, {"pat": "-ce / -se", "ex": ["house", "piece", "ice", "rice"]}], "/z/": [{"pat": "z / zz", "ex": ["zoo", "zero", "jazz", "buzz"]}, {"pat": "s (giữa 2 nguyên âm)", "ex": ["easy", "music", "busy", "rose"]}, {"pat": "-se", "ex": ["please", "close", "because"]}, {"pat": "-s (sau hữu thanh)", "ex": ["dogs", "plays", "eyes", "loves"]}], "/ʃ/": [{"pat": "sh", "ex": ["she", "shop", "fish", "wash"]}, {"pat": "-tion", "ex": ["nation", "station", "information"]}, {"pat": "-sion", "ex": ["mission", "discussion", "session"]}, {"pat": "-cial / -tial", "ex": ["special", "social", "essential"]}, {"pat": "su / ssu", "ex": ["sure", "sugar", "tissue"]}, {"pat": "ch (gốc Pháp)", "ex": ["chef", "machine", "champagne"]}], "/tʃ/": [{"pat": "ch", "ex": ["check", "chair", "teacher", "lunch"]}, {"pat": "tch", "ex": ["watch", "kitchen", "catch"]}, {"pat": "-ture", "ex": ["picture", "future", "nature"]}, {"pat": "ti (sau s)", "ex": ["question", "suggestion"]}], "/dʒ/": [{"pat": "j", "ex": ["job", "just", "enjoy", "juice"]}, {"pat": "g (trước e/i/y)", "ex": ["giant", "gym", "energy", "general"]}, {"pat": "-ge / -dge", "ex": ["change", "page", "language", "bridge", "college"]}, {"pat": "du", "ex": ["education", "graduate"]}]};

const CHAPTERS = [
  {
    id: 'ch1', num: 1, icon: 'graphic_eq',
    title: 'Nguyên âm đơn',
    fullTitle: 'Chương 1: 12 Nguyên âm đơn — Căng (Tense) vs. Chùng (Lax)',
    desc: 'Phân biệt chính xác độ căng cơ môi/má và độ mở hàm. Luyện đọc qua Micro để theo dõi tỷ lệ phát âm đúng / tổng số lần.',
    type: 'ipa',
    items: [
      {
        sym: '/iː/', word: 'sheep', ipaWord: '/ʃiːp/', tag: 'Căng (Tense)',
        anatomy: {
          lips: 'Kéo căng hai khóe miệng sang hai bên như mỉm cười tươi; cảm nhận cơ má căng rõ.',
          tongue: 'Thân lưỡi nâng cao sát vòm cứng phía trước; đầu lưỡi chạm mặt trong răng cửa dưới.',
          jaw: 'Hàm mở rất hẹp, hai hàm răng gần khép nhưng không cắn chặt.',
          air: 'Hữu thanh (cổ họng rung), luồng hơi đẩy đều và ngân nhẹ.'
        },
        vnTip: 'Đừng đọc như chữ "i" thả lỏng của tiếng Việt. Nếu khóe miệng không căng, người Mỹ sẽ nghe thành /ɪ/ (ship).',
        words: [
          { w: 'see', p: '/siː/' }, { w: 'eat', p: '/iːt/' }, { w: 'beach', p: '/biːtʃ/' }, { w: 'leave', p: '/liːv/' },
          { w: 'green', p: '/ɡɹiːn/' }, { w: 'teach', p: '/tiːtʃ/' }, { w: 'piece', p: '/piːs/' }, { w: 'believe', p: '/bɪˈliːv/' }
        ],
        pairTitle: 'Đối chiếu Căng /iː/ vs. Chùng /ɪ/',
        pairs: [
          { w1: 'sheep /ʃiːp/', w2: 'ship /ʃɪp/' }, { w1: 'leave /liːv/', w2: 'live /lɪv/' },
          { w1: 'seat /siːt/', w2: 'sit /sɪt/' }, { w1: 'cheap /tʃiːp/', w2: 'chip /tʃɪp/' }
        ],
        sentences: [
          { t: 'Please leave the green sheet on the seat.', p: '/pliːz liːv ðə ɡɹiːn ʃiːt‿ɑːn ðə siːt ↘/' },
          { t: 'We eat sweet peaches on the beach.', p: '/wiː‿ʲiːt swiːt ˈpiːtʃɪz‿ɑːn ðə biːtʃ ↘/' }
        ]
      },
      {
        sym: '/ɪ/', word: 'ship', ipaWord: '/ʃɪp/', tag: 'Chùng (Lax)',
        anatomy: {
          lips: 'Thả lỏng hoàn toàn môi và khóe miệng (tuyệt đối không cười hay kéo ngang).',
          tongue: 'Thân lưỡi hạ thấp hơn /iː/ một nấc, nằm mềm ở vị trí cao-trung bình phía trước.',
          jaw: 'Hạ nhẹ hàm dưới một chút so với /iː/.',
          air: 'Hữu thanh, âm ngắn gọn và trầm hơn chữ "i" tiếng Việt.'
        },
        vnTip: 'Mẹo Lisa Mojsin: Giữ khẩu hình như chuẩn bị nói "ê" thả lỏng nhưng lại phát ra âm "i" thật nhanh.',
        words: [
          { w: 'sit', p: '/sɪt/' }, { w: 'big', p: '/bɪɡ/' }, { w: 'live', p: '/lɪv/' }, { w: 'busy', p: '/ˈbɪzi/' },
          { w: 'women', p: '/ˈwɪmɪn/' }, { w: 'build', p: '/bɪld/' }, { w: 'minute', p: '/ˈmɪnɪt/' }, { w: 'kitchen', p: '/ˈkɪtʃən/' }
        ],
        pairTitle: 'Đối chiếu Chùng /ɪ/ vs. Căng /iː/',
        pairs: [
          { w1: 'bit /bɪt/', w2: 'beat /biːt/' }, { w1: 'fill /fɪl/', w2: 'feel /fiːl/' },
          { w1: 'slip /slɪp/', w2: 'sleep /sliːp/' }, { w1: 'hit /hɪt/', w2: 'heat /hiːt/' }
        ],
        sentences: [
          { t: 'Tim is sitting in the big ship.', p: '/tɪm‿ɪz ˈsɪdɪŋ‿ɪn ðə bɪɡ ʃɪp ↘/' },
          { t: 'This little pink ribbon is pretty.', p: '/ðɪs ˈlɪdəl pɪŋk ˈɹɪbən‿ɪz ˈpɹɪdi ↘/' }
        ]
      },
      {
        sym: '/ɛ/', word: 'bed', ipaWord: '/bɛd/', tag: 'Chùng (Lax)',
        anatomy: {
          lips: 'Môi mở tự nhiên, không bẹt sang ngang, không chu tròn.',
          tongue: 'Mặt lưỡi nằm phẳng ở độ cao trung bình; đầu lưỡi chạm nhẹ chân răng cửa dưới.',
          jaw: 'Hàm mở vừa phải (rộng hơn /ɪ/ một chút).',
          air: 'Hữu thanh, luồng hơi gọn và dứt khoát.'
        },
        vnTip: 'Gần giống âm "e" tiếng Việt nhưng giữ hàm mở tự nhiên, không kéo căng khóe miệng.',
        words: [
          { w: 'red', p: '/ɹɛd/' }, { w: 'head', p: '/hɛd/' }, { w: 'said', p: '/sɛd/' }, { w: 'friend', p: '/fɹɛnd/' },
          { w: 'bread', p: '/bɹɛd/' }, { w: 'weather', p: '/ˈwɛðɚ/' }, { w: 'check', p: '/tʃɛk/' }, { w: 'better', p: '/ˈbɛdɚ/' }
        ],
        pairTitle: 'Đối chiếu /ɛ/ vs. /æ/',
        pairs: [
          { w1: 'bed /bɛd/', w2: 'bad /bæd/' }, { w1: 'men /mɛn/', w2: 'man /mæn/' },
          { w1: 'pen /pɛn/', w2: 'pan /pæn/' }, { w1: 'send /sɛnd/', w2: 'sand /sænd/' }
        ],
        sentences: [
          { t: 'My best friend said the pen is red.', p: '/maɪ bɛst fɹɛnd sɛd ðə pɛn‿ɪz ɹɛd ↘/' },
          { t: 'Ten men met at the wet deck.', p: '/tɛn mɛn mɛt‿æt ðə wɛt dɛk ↘/' }
        ]
      },
      {
        sym: '/æ/', word: 'cat', ipaWord: '/kæt/', tag: 'Mở căng (Ash)',
        anatomy: {
          lips: 'Mở rộng theo chiều dọc đồng thời kéo nhẹ khóe miệng sang hai bên.',
          tongue: 'Mặt lưỡi ép thấp xuống sàn miệng; đầu lưỡi tì chắc vào mặt sau răng cửa dưới.',
          jaw: 'Hạ hàm dưới xuống sâu (khoảng cách giữa 2 hàm răng rộng khoảng 2 ngón tay).',
          air: 'Hữu thanh, âm vang và hơi bẹt đặc trưng của giọng Mỹ.'
        },
        vnTip: 'Không đọc thành "e" hay "a" thuần túy. Mở hàm sâu như nói "a" nhưng giữ lưỡi ở vị trí chữ "e".',
        words: [
          { w: 'apple', p: '/ˈæpəl/' }, { w: 'black', p: '/blæk/' }, { w: 'bad', p: '/bæd/' }, { w: 'laugh', p: '/læf/' },
          { w: 'family', p: '/ˈfæməli/' }, { w: 'happy', p: '/ˈhæpi/' }, { w: 'plan', p: '/plæn/' }, { w: 'matter', p: '/ˈmædɚ/' }
        ],
        pairTitle: 'Đối chiếu /æ/ vs. /ɛ/ & /ʌ/',
        pairs: [
          { w1: 'bad /bæd/', w2: 'bed /bɛd/' }, { w1: 'cap /kæp/', w2: 'cup /kʌp/' },
          { w1: 'hat /hæt/', w2: 'hot /hɑːt/' }, { w1: 'bag /bæɡ/', w2: 'beg /bɛɡ/' }
        ],
        sentences: [
          { t: 'The black cat sat on a flat mat.', p: '/ðə blæk kæt sæt‿ɑːn‿ə flæt mæt ↘/' },
          { t: 'Jack had a happy family plan.', p: '/dʒæk hæd‿ə ˈhæpi ˈfæməli plæn ↘/' }
        ]
      },
      {
        sym: '/ɑː/', word: 'hot', ipaWord: '/hɑːt/', tag: 'Mở sau',
        anatomy: {
          lips: 'Mở rộng tự nhiên, thả lỏng hoàn toàn, tuyệt đối KHÔNG chu tròn môi.',
          tongue: 'Toàn bộ lưỡi hạ thấp và kéo lùi nhẹ về phía sau họng.',
          jaw: 'Hạ hàm dưới tối đa như khi bác sĩ yêu cầu há miệng nói "Aaa".',
          air: 'Hữu thanh, luồng hơi thoát tự do từ sâu trong khoang miệng.'
        },
        vnTip: 'Trong giọng Mỹ, chữ "o" trong hot, stop, job, doctor đều mở miệng đọc thành /ɑː/ (như "a" trầm), không tròn môi.',
        words: [
          { w: 'stop', p: '/stɑːp/' }, { w: 'father', p: '/ˈfɑːðɚ/' }, { w: 'job', p: '/dʒɑːb/' }, { w: 'watch', p: '/wɑːtʃ/' },
          { w: 'doctor', p: '/ˈdɑːktɚ/' }, { w: 'problem', p: '/ˈpɹɑːbləm/' }, { w: 'clock', p: '/klɑːk/' }, { w: 'bottle', p: '/ˈbɑːdəl/' }
        ],
        pairTitle: 'Đối chiếu /ɑː/ (Mỹ) vs. /ʌ/',
        pairs: [
          { w1: 'cop /kɑːp/', w2: 'cup /kʌp/' }, { w1: 'lock /lɑːk/', w2: 'luck /lʌk/' },
          { w1: 'hot /hɑːt/', w2: 'hut /hʌt/' }, { w1: 'not /nɑːt/', w2: 'nut /nʌt/' }
        ],
        sentences: [
          { t: 'Tom got a hot coffee at the shop.', p: '/tɑːm ɡɑːd‿ə hɑːt ˈkɔːfi‿ʲæt ðə ʃɑːp ↘/' },
          { t: 'The doctor solved a common problem.', p: '/ðə ˈdɑːktɚ sɑːlvd‿ə ˈkɑːmən ˈpɹɑːbləm ↘/' }
        ]
      },
      {
        sym: '/ɔː/', word: 'law', ipaWord: '/lɔː/', tag: 'Tròn mở sau',
        anatomy: {
          lips: 'Môi hơi tròn hình bầu dục theo chiều dọc và đẩy nhẹ ra trước.',
          tongue: 'Gốc lưỡi hạ thấp và kéo về phía sau họng.',
          jaw: 'Hàm mở khá rộng (hơi khép hơn /ɑː/ một chút).',
          air: 'Hữu thanh, âm sâu và vang.'
        },
        vnTip: 'Trước âm /ɹ/ hoặc /l/ (more, door, call, talk, small), giữ môi tròn rõ rệt.',
        words: [
          { w: 'call', p: '/kɔːl/' }, { w: 'talk', p: '/tɔːk/' }, { w: 'water', p: '/ˈwɔːdɚ/' }, { w: 'coffee', p: '/ˈkɔːfi/' },
          { w: 'caught', p: '/kɔːt/' }, { w: 'small', p: '/smɔːl/' }, { w: 'daughter', p: '/ˈdɔːdɚ/' }, { w: 'always', p: '/ˈɔːlweɪz/' }
        ],
        pairTitle: 'Đối chiếu /ɔː/ vs. /oʊ/',
        pairs: [
          { w1: 'law /lɔː/', w2: 'low /loʊ/' }, { w1: 'caught /kɔːt/', w2: 'coat /koʊt/' },
          { w1: 'walk /wɔːk/', w2: 'woke /woʊk/' }, { w1: 'saw /sɔː/', w2: 'so /soʊ/' }
        ],
        sentences: [
          { t: 'Paul always walks his small dog.', p: '/pɔːl ˈɔːlweɪz wɔːks hɪz smɔːl dɔːɡ ↘/' },
          { t: 'My daughter bought warm water.', p: '/maɪ ˈdɔːdɚ bɔːt wɔːɹm ˈwɔːdɚ ↘/' }
        ]
      },
      {
        sym: '/ʌ/', word: 'cup', ipaWord: '/kʌp/', tag: 'Trung tâm ngắn',
        anatomy: {
          lips: 'Môi ở trạng thái nghỉ tự nhiên nhất, không căng, không tròn.',
          tongue: 'Lưỡi nằm giữa khoang miệng ở độ cao trung bình, hoàn toàn mềm.',
          jaw: 'Hàm mở nhẹ (ít mở hơn /ɑː/ đáng kể).',
          air: 'Hữu thanh, bật hơi ngắn và dứt khoát.'
        },
        vnTip: 'Nghe gần giống âm "ă" hoặc "â" mở nhẹ trong tiếng Việt. Chỉ xuất hiện ở âm tiết CÓ nhấn trọng âm.',
        words: [
          { w: 'love', p: '/lʌv/' }, { w: 'money', p: '/ˈmʌni/' }, { w: 'sun', p: '/sʌn/' }, { w: 'country', p: '/ˈkʌntɹi/' },
          { w: 'brother', p: '/ˈbɹʌðɚ/' }, { w: 'young', p: '/jʌŋ/' }, { w: 'enough', p: '/ɪˈnʌf/' }, { w: 'come', p: '/kʌm/' }
        ],
        pairTitle: 'Đối chiếu /ʌ/ vs. /ɑː/ & /æ/',
        pairs: [
          { w1: 'cup /kʌp/', w2: 'cop /kɑːp/' }, { w1: 'luck /lʌk/', w2: 'lock /lɑːk/' },
          { w1: 'cut /kʌt/', w2: 'cat /kæt/' }, { w1: 'run /ɹʌn/', w2: 'ran /ɹæn/' }
        ],
        sentences: [
          { t: 'My brother loves sunny summer days.', p: '/maɪ ˈbɹʌðɚ lʌvz ˈsʌni ˈsʌmɚ deɪz ↘/' },
          { t: 'Come up for a cup of lunch.', p: '/kʌm‿ʌp fɚ‿ə kʌp‿əv lʌntʃ ↘/' }
        ]
      },
      {
        sym: '/ə/', word: 'about', ipaWord: '/əˈbaʊt/', tag: 'Schwa (Yếu)',
        anatomy: {
          lips: 'Gần như khép hờ tự nhiên, không tốn lực cơ mặt.',
          tongue: 'Lưỡi nằm im ở vị trí trung tâm, hoàn toàn thư giãn.',
          jaw: 'Hàm chỉ hé mở rất nhỏ, không hạ hàm.',
          air: 'Hữu thanh nhưng cực nhẹ, lướt nhanh trong tích tắc.'
        },
        vnTip: 'Âm phổ biến nhất tiếng Anh. Mọi nguyên âm không mang trọng âm đều giảm về tiếng "ơ" cực nhẹ này.',
        words: [
          { w: 'banana', p: '/bəˈnænə/' }, { w: 'sofa', p: '/ˈsoʊfə/' }, { w: 'support', p: '/səˈpɔːɹt/' }, { w: 'today', p: '/təˈdeɪ/' },
          { w: 'camera', p: '/ˈkæmɚə/' }, { w: 'police', p: '/pəˈliːs/' }, { w: 'supply', p: '/səˈplaɪ/' }, { w: 'away', p: '/əˈweɪ/' }
        ],
        pairTitle: 'Giảm âm thành Schwa /ə/',
        pairs: [
          { w1: 'a book /ə bʊk/', w2: 'to go /tə ɡoʊ/' },
          { w1: 'problem /ˈpɹɑːbləm/', w2: 'family /ˈfæməli/' }
        ],
        sentences: [
          { t: 'I have a problem about the banana.', p: '/aɪ hæv‿ə ˈpɹɑːbləm‿əˈbaʊt ðə bəˈnænə ↘/' },
          { t: 'Today we support a local family.', p: '/təˈdeɪ wi səˈpɔːɹd‿ə ˈloʊkəl ˈfæməli ↘/' }
        ]
      },
      {
        sym: '/ɝː/', word: 'bird', ipaWord: '/bɝːd/', tag: 'Cong lưỡi nhấn',
        anatomy: {
          lips: 'Hơi chu tròn nhẹ về phía trước (như chuẩn bị đọc âm /w/).',
          tongue: 'Cuộn đầu lưỡi lên hướng giữa vòm miệng (hoặc kéo gốc lưỡi về sau), hai rìa lưỡi chạm răng hàm trên; đầu lưỡi KHÔNG chạm vòm miệng.',
          jaw: 'Hàm mở hẹp, giữ cố định suốt âm tiết.',
          air: 'Hữu thanh, âm dày, trầm và vang đặc trưng giọng Mỹ.'
        },
        vnTip: 'Phải cuộn lưỡi ngay từ giây đầu tiên phát ra âm, không đọc thành "ơ" phẳng rồi mới cong lưỡi.',
        words: [
          { w: 'work', p: '/wɝːk/' }, { w: 'learn', p: '/lɝːn/' }, { w: 'first', p: '/fɝːst/' }, { w: 'girl', p: '/ɡɝːl/' },
          { w: 'world', p: '/wɝːld/' }, { w: 'turn', p: '/tɝːn/' }, { w: 'heard', p: '/hɝːd/' }, { w: 'nurse', p: '/nɝːs/' }
        ],
        pairTitle: 'Đối chiếu /ɝː/ vs. /ɔːɹ/',
        pairs: [
          { w1: 'work /wɝːk/', w2: 'walk /wɔːk/' }, { w1: 'shirt /ʃɝːt/', w2: 'short /ʃɔːɹt/' },
          { w1: 'bird /bɝːd/', w2: 'board /bɔːɹd/' }
        ],
        sentences: [
          { t: 'The early bird learns to work first.', p: '/ði‿ʲˈɝːli bɝːd lɝːnz tə wɝːk fɝːst ↘/' },
          { t: 'The nurse heard a word about the world.', p: '/ðə nɝːs hɝːd‿ə wɝːd‿əˈbaʊt ðə wɝːld ↘/' }
        ]
      },
      {
        sym: '/ɚ/', word: 'teacher', ipaWord: '/ˈtiːtʃɚ/', tag: 'Cong lưỡi yếu',
        anatomy: {
          lips: 'Môi thả lỏng, chỉ hơi khum rất nhẹ.',
          tongue: 'Tương tự /ɝː/ nhưng lướt nhanh và nhẹ hơn vì ở âm tiết KHÔNG nhấn trọng âm.',
          jaw: 'Hàm mở rất nhỏ.',
          air: 'Hữu thanh nhẹ, kết thúc gọn.'
        },
        vnTip: 'Giọng Mỹ luôn cuộn nhẹ lưỡi ở các đuôi -er, -or, -ar (water, doctor, dollar, better).',
        words: [
          { w: 'water', p: '/ˈwɔːdɚ/' }, { w: 'mother', p: '/ˈmʌðɚ/' }, { w: 'doctor', p: '/ˈdɑːktɚ/' }, { w: 'better', p: '/ˈbɛdɚ/' },
          { w: 'paper', p: '/ˈpeɪpɚ/' }, { w: 'dollar', p: '/ˈdɑːlɚ/' }, { w: 'summer', p: '/ˈsʌmɚ/' }, { w: 'dinner', p: '/ˈdɪnɚ/' }
        ],
        pairTitle: 'Nhấn /ɝː/ vs. Không nhấn /ɚ/',
        pairs: [
          { w1: 'her /hɝː/', w2: 'mother /ˈmʌðɚ/' }, { w1: 'bird /bɝːd/', w2: 'better /ˈbɛdɚ/' }
        ],
        sentences: [
          { t: 'My mother and father had dinner together.', p: '/maɪ ˈmʌðɚ‿ən ˈfɑːðɚ hæd ˈdɪnɚ təˈɡɛðɚ ↘/' },
          { t: 'The teacher gave better paper later.', p: '/ðə ˈtiːtʃɚ ɡeɪv ˈbɛdɚ ˈpeɪpɚ ˈleɪdɚ ↘/' }
        ]
      },
      {
        sym: '/ʊ/', word: 'book', ipaWord: '/bʊk/', tag: 'Chùng (Lax)',
        anatomy: {
          lips: 'Chỉ hơi khum nhẹ, cơ môi và má thả lỏng hoàn toàn (không chu căng).',
          tongue: 'Phần cuống lưỡi nâng nhẹ về phía sau; đầu lưỡi thả lỏng.',
          jaw: 'Hàm mở nhỏ tự nhiên.',
          air: 'Hữu thanh, ngắn và dứt khoát.'
        },
        vnTip: 'Không chu môi đọc thành "u" tiếng Việt. Thả lỏng môi như chuẩn bị nói "ư" nhưng phát ra âm "u" ngắn.',
        words: [
          { w: 'good', p: '/ɡʊd/' }, { w: 'look', p: '/lʊk/' }, { w: 'put', p: '/pʊt/' }, { w: 'woman', p: '/ˈwʊmən/' },
          { w: 'could', p: '/kʊd/' }, { w: 'should', p: '/ʃʊd/' }, { w: 'sugar', p: '/ˈʃʊɡɚ/' }, { w: 'foot', p: '/fʊt/' }
        ],
        pairTitle: 'Đối chiếu Chùng /ʊ/ vs. Căng /uː/',
        pairs: [
          { w1: 'pull /pʊl/', w2: 'pool /puːl/' }, { w1: 'full /fʊl/', w2: 'fool /fuːl/' },
          { w1: 'look /lʊk/', w2: 'Luke /luːk/' }
        ],
        sentences: [
          { t: 'Look at that good cook book.', p: '/lʊk‿æt ðæt ɡʊd kʊk bʊk ↘/' },
          { t: 'She put a little sugar in the pudding.', p: '/ʃi pʊd‿ə ˈlɪdəl ˈʃʊɡɚ‿ɪn ðə ˈpʊdɪŋ ↘/' }
        ]
      },
      {
        sym: '/uː/', word: 'food', ipaWord: '/fuːd/', tag: 'Căng (Tense)',
        anatomy: {
          lips: 'Chu tròn căng và đẩy hẳn về phía trước tạo vòng tròn nhỏ như huýt sáo.',
          tongue: 'Cuống lưỡi nâng cao sát vòm mềm phía sau; đầu lưỡi lùi nhẹ khỏi răng dưới.',
          jaw: 'Hàm mở hẹp, giữ cơ môi căng tròn suốt chiều dài âm.',
          air: 'Hữu thanh, luồng hơi đi tập trung qua vòng môi nhỏ.'
        },
        vnTip: 'Chu môi tròn hơn và sâu hơn chữ "u" tiếng Việt. Soi gương phải thấy cơ môi nhô ra rõ.',
        words: [
          { w: 'blue', p: '/bluː/' }, { w: 'true', p: '/tɹuː/' }, { w: 'school', p: '/skuːl/' }, { w: 'move', p: '/muːv/' },
          { w: 'group', p: '/ɡɹuːp/' }, { w: 'music', p: '/ˈmjuːzɪk/' }, { w: 'juice', p: '/dʒuːs/' }, { w: 'choose', p: '/tʃuːz/' }
        ],
        pairTitle: 'Đối chiếu Căng /uː/ vs. Chùng /ʊ/',
        pairs: [
          { w1: 'pool /puːl/', w2: 'pull /pʊl/' }, { w1: 'fool /fuːl/', w2: 'full /fʊl/' }
        ],
        sentences: [
          { t: 'Sue moved to a new blue school.', p: '/suː muːvd tuː‿ʷə nuː bluː skuːl ↘/' },
          { t: 'The group chose cool fruit juice.', p: '/ðə ɡɹuːp tʃoʊz kuːl fɹuːt dʒuːs ↘/' }
        ]
      }
    ]
  },
  {
    id: 'ch2', num: 2, icon: 'trending_up',
    title: 'Nguyên âm đôi',
    fullTitle: 'Chương 2: 5 Nguyên âm đôi (Diphthongs) — Quy tắc Trượt Âm',
    desc: 'Nguyên âm đôi gồm 2 vị trí khẩu hình nối liền mạch: âm đầu rõ dài (70%) trượt mượt sang /ɪ/ hoặc /ʊ/ (30%).',
    type: 'ipa',
    items: [
      {
        sym: '/eɪ/', word: 'day', ipaWord: '/deɪ/', tag: 'Trượt về /ɪ/',
        anatomy: {
          lips: 'Bắt đầu mở tự nhiên, sau đó kéo nhẹ khóe miệng sang ngang ở cuối.',
          tongue: 'Nâng từ vị trí trung bình (/ɛ/) trượt lên cao phía trước (/ɪ/).',
          jaw: 'Hàm khép dần từ mở vừa lên gần khép.',
          air: 'Hữu thanh, chuyển dịch mượt không ngắt quãng.'
        },
        vnTip: 'Tránh đọc thành chữ "ê" đứng yên. Phải có độ lướt nhẹ lên "i" ở cuối.',
        words: [
          { w: 'name', p: '/neɪm/' }, { w: 'make', p: '/meɪk/' }, { w: 'rain', p: '/ɹeɪn/' }, { w: 'great', p: '/ɡɹeɪt/' },
          { w: 'place', p: '/pleɪs/' }, { w: 'change', p: '/tʃeɪndʒ/' }, { w: 'wait', p: '/weɪt/' }, { w: 'table', p: '/ˈteɪbəl/' }
        ],
        pairTitle: 'Đối chiếu /eɪ/ vs. /ɛ/',
        pairs: [
          { w1: 'late /leɪt/', w2: 'let /lɛt/' }, { w1: 'pain /peɪn/', w2: 'pen /pɛn/' }, { w1: 'taste /teɪst/', w2: 'test /tɛst/' }
        ],
        sentences: [
          { t: 'James made a great cake today.', p: '/dʒeɪmz meɪd‿ə ɡɹeɪt keɪk təˈdeɪ ↘/' },
          { t: 'Please wait at the same train station.', p: '/pliːz weɪt‿æt ðə seɪm tɹeɪn ˈsteɪʃən ↘/' }
        ]
      },
      {
        sym: '/oʊ/', word: 'go', ipaWord: '/ɡoʊ/', tag: 'Trượt về /ʊ/',
        anatomy: {
          lips: 'Bắt đầu hơi tròn mở, sau đó thu nhỏ và chu tròn hẳn về phía trước ở cuối.',
          tongue: 'Lùi về phía sau và nâng dần theo chuyển động chu môi.',
          jaw: 'Hàm khép dần khi môi thu tròn lại.',
          air: 'Hữu thanh, âm trầm ấm và khép tròn rõ.'
        },
        vnTip: 'Chữ "ô" tiếng Việt đứng yên, còn /oʊ/ giọng Mỹ bắt buộc phải chu tròn môi rõ ở cuối.',
        words: [
          { w: 'home', p: '/hoʊm/' }, { w: 'know', p: '/noʊ/' }, { w: 'phone', p: '/foʊn/' }, { w: 'boat', p: '/boʊt/' },
          { w: 'open', p: '/ˈoʊpən/' }, { w: 'cold', p: '/koʊld/' }, { w: 'show', p: '/ʃoʊ/' }, { w: 'window', p: '/ˈwɪndoʊ/' }
        ],
        pairTitle: 'Đối chiếu /oʊ/ vs. /ɔː/',
        pairs: [
          { w1: 'coat /koʊt/', w2: 'caught /kɔːt/' }, { w1: 'low /loʊ/', w2: 'law /lɔː/' }, { w1: 'boat /boʊt/', w2: 'bought /bɔːt/' }
        ],
        sentences: [
          { t: 'Go home and close the window slowly.', p: '/ɡoʊ hoʊm‿ən kloʊz ðə ˈwɪndoʊ ˈsloʊli ↘/' },
          { t: 'I know Joe spoke on the phone.', p: '/aɪ noʊ dʒoʊ spoʊk‿ɑːn ðə foʊn ↘/' }
        ]
      },
      {
        sym: '/aɪ/', word: 'time', ipaWord: '/taɪm/', tag: 'Trượt về /ɪ/',
        anatomy: {
          lips: 'Mở rộng theo chiều dọc lúc đầu, sau đó kéo nhẹ sang ngang.',
          tongue: 'Từ sàn miệng thấp (/ɑ/) trượt dài lên vòm trước (/ɪ/).',
          jaw: 'Chuyển động hàm lớn nhất: từ hạ sâu chuyển lên khép hẹp.',
          air: 'Hữu thanh, dài hơn trước phụ âm hữu thanh (ride) và gọn hơn trước vô thanh (write).'
        },
        vnTip: 'Mở hàm sâu hơn và trượt mượt hơn "ai" tiếng Việt, nhất là khi có phụ âm cuối.',
        words: [
          { w: 'my', p: '/maɪ/' }, { w: 'like', p: '/laɪk/' }, { w: 'night', p: '/naɪt/' }, { w: 'buy', p: '/baɪ/' },
          { w: 'smile', p: '/smaɪl/' }, { w: 'drive', p: '/dɹaɪv/' }, { w: 'idea', p: '/aɪˈdiːə/' }, { w: 'right', p: '/ɹaɪt/' }
        ],
        pairTitle: 'Độ dài /aɪ/ trước hữu thanh vs. vô thanh',
        pairs: [
          { w1: 'ride /ɹaɪd/', w2: 'write /ɹaɪt/' }, { w1: 'eyes /aɪz/', w2: 'ice /aɪs/' }
        ],
        sentences: [
          { t: 'I would like to drive at night.', p: '/aɪ wʊd laɪk tə dɹaɪv‿æt naɪt ↘/' },
          { t: 'Mike has a bright idea this time.', p: '/maɪk hæz‿ə bɹaɪt‿aɪˈdiːə ðɪs taɪm ↘/' }
        ]
      },
      {
        sym: '/aʊ/', word: 'now', ipaWord: '/naʊ/', tag: 'Trượt về /ʊ/',
        anatomy: {
          lips: 'Từ mở rộng tự nhiên chuyển sang chu tròn nhỏ về phía trước.',
          tongue: 'Từ vị trí thấp giữa miệng trượt lùi lên phần sau vòm mềm.',
          jaw: 'Hàm mở rộng lúc đầu rồi nâng lên khép lại.',
          air: 'Hữu thanh, luồng hơi liền mạch từ mở sang tròn.'
        },
        vnTip: 'Không đọc gọn như "ao" tiếng Việt; cuối âm môi phải chu tròn rõ về phía trước.',
        words: [
          { w: 'out', p: '/aʊt/' }, { w: 'house', p: '/haʊs/' }, { w: 'down', p: '/daʊn/' }, { w: 'town', p: '/taʊn/' },
          { w: 'sound', p: '/saʊnd/' }, { w: 'around', p: '/əˈɹaʊnd/' }, { w: 'cloud', p: '/klaʊd/' }, { w: 'flower', p: '/ˈflaʊɚ/' }
        ],
        pairTitle: 'Đối chiếu /aʊ/ vs. /oʊ/',
        pairs: [
          { w1: 'now /naʊ/', w2: 'no /noʊ/' }, { w1: 'town /taʊn/', w2: 'tone /toʊn/' }
        ],
        sentences: [
          { t: 'Come down to our house around town.', p: '/kʌm daʊn tuː‿ʷaʊɚ haʊs‿əˈɹaʊnd taʊn ↘/' },
          { t: 'The loud sound echoed outside.', p: '/ðə laʊd saʊnd ˈɛkoʊd‿aʊtˈsaɪd ↘/' }
        ]
      },
      {
        sym: '/ɔɪ/', word: 'boy', ipaWord: '/bɔɪ/', tag: 'Trượt về /ɪ/',
        anatomy: {
          lips: 'Bắt đầu với môi chu tròn (/ɔ/), sau đó giãn ngang về vị trí cười nhẹ (/ɪ/).',
          tongue: 'Từ phía sau khoang miệng trượt nhanh về phía trước lên cao.',
          jaw: 'Hàm mở vừa phải rồi nâng nhẹ ở cuối.',
          air: 'Hữu thanh, chuyển đổi rõ từ tròn môi sang dẹt môi.'
        },
        vnTip: 'Chuyển động môi rõ ràng từ tròn sang ngang giúp âm vang và tự nhiên hơn "oi" tiếng Việt.',
        words: [
          { w: 'voice', p: '/vɔɪs/' }, { w: 'choice', p: '/tʃɔɪs/' }, { w: 'enjoy', p: '/ɪnˈdʒɔɪ/' }, { w: 'noise', p: '/nɔɪz/' },
          { w: 'point', p: '/pɔɪnt/' }, { w: 'join', p: '/dʒɔɪn/' }, { w: 'coin', p: '/kɔɪn/' }, { w: 'oil', p: '/ɔɪl/' }
        ],
        pairTitle: 'Luyện /ɔɪ/ trong từ vựng thông dụng',
        pairs: [
          { w1: 'enjoy /ɪnˈdʒɔɪ/', w2: 'avoid /əˈvɔɪd/' }, { w1: 'boy /bɔɪ/', w2: 'buy /baɪ/' }
        ],
        sentences: [
          { t: 'The boy enjoyed the joyful noise.', p: '/ðə bɔɪ‿ʲɪnˈdʒɔɪd ðə ˈdʒɔɪfəl nɔɪz ↘/' },
          { t: 'Roy made a good choice to join us.', p: '/ɹɔɪ meɪd‿ə ɡʊd tʃɔɪs tə dʒɔɪn‿ʌs ↘/' }
        ]
      }
    ]
  },
  {
    id: 'ch3', num: 3, icon: 'record_voice_over',
    title: 'Phụ âm Mỹ',
    fullTitle: 'Chương 3: 14 Phụ âm cốt lõi & Dễ sai nhất của người Việt',
    desc: 'Phân biệt phụ âm Vô thanh (bật hơi, không rung cổ) vs. Hữu thanh (rung cổ), cặp TH thè lưỡi, American R và Dark L.',
    type: 'ipa',
    items: [
      {
        sym: '/θ/', word: 'think', ipaWord: '/θɪŋk/', tag: 'TH Vô thanh',
        anatomy: {
          lips: 'Môi mở nhẹ tự nhiên, không chạm vào lưỡi hay răng.',
          tongue: 'Đưa đầu lưỡi nhô nhẹ ra giữa hai hàm răng (soi gương phải thấy đầu lưỡi).',
          jaw: 'Hàm mở nhỏ, không cắn chặt lưỡi.',
          air: 'VÔ THANH — thổi luồng gió liên tục qua khe răng-lưỡi; cổ họng KHÔNG rung.'
        },
        vnTip: 'Không đọc thành "th" tiếng Việt. Phải đưa đầu lưỡi ra giữa 2 răng cả ở đầu và cuối từ.',
        words: [
          { w: 'three', p: '/θɹiː/' }, { w: 'thank', p: '/θæŋk/' }, { w: 'mouth', p: '/maʊθ/' }, { w: 'healthy', p: '/ˈhɛlθi/' },
          { w: 'month', p: '/mʌnθ/' }, { w: 'both', p: '/boʊθ/' }, { w: 'earth', p: '/ɝːθ/' }, { w: 'nothing', p: '/ˈnʌθɪŋ/' }
        ],
        pairTitle: 'Đối chiếu /θ/ vs. /t/ & /s/',
        pairs: [{ w1: 'thank /θæŋk/', w2: 'tank /tæŋk/' }, { w1: 'thick /θɪk/', w2: 'sick /sɪk/' }],
        sentences: [
          { t: 'I think thirty-three athletes are healthy.', p: '/aɪ θɪŋk ˈθɝːdi θɹiː ˈæθliːts‿ɑːɹ ˈhɛlθi ↘/' },
          { t: 'Both of them thanked him this month.', p: '/boʊθ‿əv ðəm θæŋkt hɪm ðɪs mʌnθ ↘/' }
        ]
      },
      {
        sym: '/ð/', word: 'this', ipaWord: '/ðɪs/', tag: 'TH Hữu thanh',
        anatomy: {
          lips: 'Môi thả lỏng tự nhiên.',
          tongue: 'Đầu lưỡi đặt nhẹ giữa hai hàm răng giống hệt âm /θ/.',
          jaw: 'Hàm mở nhỏ, không nghiến răng.',
          air: 'HỮU THANH — đẩy hơi đồng thời làm rung mạnh dây thanh quản (đầu lưỡi tê rung).'
        },
        vnTip: 'Tránh đọc thành "d" hay "đ" tiếng Việt. Xuất hiện cực nhiều ở the, this, that, they, them, mother.',
        words: [
          { w: 'the', p: '/ðə/' }, { w: 'that', p: '/ðæt/' }, { w: 'mother', p: '/ˈmʌðɚ/' }, { w: 'breathe', p: '/bɹiːð/' },
          { w: 'weather', p: '/ˈwɛðɚ/' }, { w: 'smooth', p: '/smuːð/' }, { w: 'together', p: '/təˈɡɛðɚ/' }, { w: 'brother', p: '/ˈbɹʌðɚ/' }
        ],
        pairTitle: 'Đối chiếu /ð/ vs. /d/ & /z/',
        pairs: [{ w1: 'they /ðeɪ/', w2: 'day /deɪ/' }, { w1: 'breathe /bɹiːð/', w2: 'breeze /bɹiːz/' }],
        sentences: [
          { t: 'My mother and father like this weather.', p: '/maɪ ˈmʌðɚ‿ən ˈfɑːðɚ laɪk ðɪs ˈwɛðɚ ↘/' },
          { t: 'They gathered together over there.', p: '/ðeɪ ˈɡæðɚd təˈɡɛðɚ‿ˈoʊvɚ ðɛɹ ↘/' }
        ]
      },
      {
        sym: '/ɹ/', word: 'red', ipaWord: '/ɹɛd/', tag: 'American R',
        anatomy: {
          lips: 'Hơi chu tròn nhẹ về phía trước (nhất là đầu từ).',
          tongue: 'Cuộn đầu lưỡi lên hướng giữa vòm miệng, hai rìa lưỡi ép nhẹ răng hàm trên; đầu lưỡi KHÔNG chạm vòm miệng.',
          jaw: 'Hàm mở nhỏ cố định.',
          air: 'Hữu thanh, âm tròn và vang.'
        },
        vnTip: 'Khác hẳn chữ "r" rung lưỡi tiếng Việt. Nếu đầu lưỡi chạm vòm miệng, âm sẽ bị biến thành /l/.',
        words: [
          { w: 'right', p: '/ɹaɪt/' }, { w: 'around', p: '/əˈɹaʊnd/' }, { w: 'car', p: '/kɑːɹ/' }, { w: 'very', p: '/ˈvɛɹi/' },
          { w: 'ready', p: '/ˈɹɛdi/' }, { w: 'story', p: '/ˈstɔːɹi/' }, { w: 'great', p: '/ɡɹeɪt/' }, { w: 'street', p: '/stɹiːt/' }
        ],
        pairTitle: 'Đối chiếu /ɹ/ vs. /l/',
        pairs: [{ w1: 'right /ɹaɪt/', w2: 'light /laɪt/' }, { w1: 'pray /pɹeɪ/', w2: 'play /pleɪ/' }],
        sentences: [
          { t: 'Richard drove his red car around the road.', p: '/ˈɹɪtʃɚd dɹoʊv hɪz ɹɛd kɑːɹ‿əˈɹaʊnd ðə ɹoʊd ↘/' },
          { t: 'The green train arrived right on time.', p: '/ðə ɡɹiːn tɹeɪn‿əˈɹaɪvd ɹaɪt‿ɑːn taɪm ↘/' }
        ]
      },
      {
        sym: '/l/', word: 'light / full', ipaWord: '/laɪt/ - /fʊl/', tag: 'Light & Dark L',
        anatomy: {
          lips: 'Môi thả lỏng, không chu tròn.',
          tongue: 'Light L (đầu từ): Đầu lưỡi ấn gờ lợi trên rồi bật xuống. Dark L (cuối từ): Nâng đầu lưỡi chạm gờ lợi trên và GIỮ NGUYÊN.',
          jaw: 'Hàm mở nhỏ tự nhiên.',
          air: 'Hữu thanh, hơi thoát qua hai bên rìa lưỡi.'
        },
        vnTip: 'Người Việt hay nuốt Dark L cuối từ (feel, call, small, people). Hãy chạm đầu lưỡi lên gờ lợi khi kết thúc từ.',
        words: [
          { w: 'love', p: '/lʌv/' }, { w: 'call', p: '/kɔːl/' }, { w: 'people', p: '/ˈpiːpəl/' }, { w: 'world', p: '/wɝːld/' },
          { w: 'feel', p: '/fiːl/' }, { w: 'table', p: '/ˈteɪbəl/' }, { w: 'smile', p: '/smaɪl/' }, { w: 'school', p: '/skuːl/' }
        ],
        pairTitle: 'Light L (đầu) vs. Dark L (cuối)',
        pairs: [{ w1: 'like /laɪk/', w2: 'feel /fiːl/' }, { w1: 'little /ˈlɪdəl/', w2: 'bell /bɛl/' }],
        sentences: [
          { t: 'All the little people will call later.', p: '/ɔːl ðə ˈlɪdəl ˈpiːpəl wɪl kɔːl ˈleɪdɚ ↘/' },
          { t: 'Bill feels well at the local pool.', p: '/bɪl fiːlz wɛl‿æt ðə ˈloʊkəl puːl ↘/' }
        ]
      },
      {
        sym: '/p/', word: 'pen', ipaWord: '/pɛn/', tag: 'Bật hơi vô thanh',
        anatomy: {
          lips: 'Mím chặt hai môi nén áp suất hơi bên trong.',
          tongue: 'Lưỡi thả lỏng ở sàn miệng.',
          jaw: 'Hàm khép khi nén hơi rồi mở nhanh khi bật.',
          air: 'VÔ THANH — bật mạnh luồng gió ra ngoài.'
        },
        vnTip: 'Chữ "p" đầu từ trong tiếng Anh Mỹ phải bật gió mạnh hơn nhiều so với tiếng Việt.',
        words: [
          { w: 'paper', p: '/ˈpeɪpɚ/' }, { w: 'people', p: '/ˈpiːpəl/' }, { w: 'happy', p: '/ˈhæpi/' }, { w: 'stop', p: '/stɑːp/' },
          { w: 'cup', p: '/kʌp/' }, { w: 'park', p: '/pɑːɹk/' }, { w: 'apple', p: '/ˈæpəl/' }, { w: 'help', p: '/hɛlp/' }
        ],
        pairTitle: 'Đối chiếu /p/ vs. /b/',
        pairs: [{ w1: 'pie /paɪ/', w2: 'buy /baɪ/' }, { w1: 'pack /pæk/', w2: 'back /bæk/' }],
        sentences: [
          { t: 'Peter picked a purple paper cup.', p: '/ˈpiːdɚ pɪkt‿ə ˈpɝːpəl ˈpeɪpɚ kʌp ↘/' },
          { t: 'Please put the apple on the plate.', p: '/pliːz pʊt ði‿ʲˈæpəl‿ɑːn ðə pleɪt ↘/' }
        ]
      },
      {
        sym: '/t/', word: 'time', ipaWord: '/taɪm/', tag: 'Bật hơi đầu từ',
        anatomy: {
          lips: 'Môi mở nhẹ tự nhiên.',
          tongue: 'Đầu lưỡi ấn chắc gờ lợi ngay sau răng cửa trên rồi bật nhanh xuống.',
          jaw: 'Hàm mở nhỏ.',
          air: 'VÔ THANH — bật gió mạnh khi đứng đầu từ hoặc âm tiết có trọng âm.'
        },
        vnTip: 'Bật hơi mạnh hơn chữ "t" tiếng Việt khi đứng đầu từ (time, table, today).',
        words: [
          { w: 'time', p: '/taɪm/' }, { w: 'table', p: '/ˈteɪbəl/' }, { w: 'take', p: '/teɪk/' }, { w: 'tell', p: '/tɛl/' },
          { w: 'today', p: '/təˈdeɪ/' }, { w: 'ticket', p: '/ˈtɪkɪt/' }, { w: 'ten', p: '/tɛn/' }, { w: 'talk', p: '/tɔːk/' }
        ],
        pairTitle: 'Đối chiếu /t/ vs. /d/',
        pairs: [{ w1: 'time /taɪm/', w2: 'dime /daɪm/' }, { w1: 'coat /koʊt/', w2: 'code /koʊd/' }],
        sentences: [
          { t: 'Take ten tickets to the top table.', p: '/teɪk tɛn ˈtɪkɪts tə ðə tɑːp ˈteɪbəl ↘/' },
          { t: 'Tom talked about the time today.', p: '/tɑːm tɔːkt‿əˈbaʊt ðə taɪm təˈdeɪ ↘/' }
        ]
      },
      {
        sym: '/k/', word: 'key', ipaWord: '/kiː/', tag: 'Bật hơi vòm mềm',
        anatomy: {
          lips: 'Môi mở tự nhiên.',
          tongue: 'Cuống lưỡi nâng chặn chặt vòm mềm phía sau rồi bật xuống.',
          jaw: 'Hàm mở vừa.',
          air: 'VÔ THANH — bật gió mạnh khi đứng đầu âm tiết nhấn trọng âm.'
        },
        vnTip: 'Bật hơi mạnh ở đầu từ và bật nhẹ rõ ràng khi đứng cuối từ (book, back, work).',
        words: [
          { w: 'coffee', p: '/ˈkɔːfi/' }, { w: 'cold', p: '/koʊld/' }, { w: 'book', p: '/bʊk/' }, { w: 'work', p: '/wɝːk/' },
          { w: 'kitchen', p: '/ˈkɪtʃən/' }, { w: 'music', p: '/ˈmjuːzɪk/' }, { w: 'black', p: '/blæk/' }, { w: 'cake', p: '/keɪk/' }
        ],
        pairTitle: 'Đối chiếu /k/ vs. /ɡ/',
        pairs: [{ w1: 'coat /koʊt/', w2: 'goat /ɡoʊt/' }, { w1: 'back /bæk/', w2: 'bag /bæɡ/' }],
        sentences: [
          { t: 'Kate cooked a carrot cake in the kitchen.', p: '/keɪt kʊkt‿ə ˈkæɹət keɪk‿ɪn ðə ˈkɪtʃən ↘/' },
          { t: 'Keep the cold coffee cup clean.', p: '/kiːp ðə koʊld ˈkɔːfi kʌp kliːn ↘/' }
        ]
      },
      {
        sym: '/f/', word: 'five', ipaWord: '/faɪv/', tag: 'Răng-môi vô thanh',
        anatomy: {
          lips: 'Răng cửa trên chạm nhẹ vào mặt trong môi dưới.',
          tongue: 'Lưỡi thả lỏng.',
          jaw: 'Hàm khép nhẹ.',
          air: 'VÔ THANH — thổi gió đều qua khe răng-môi; cổ họng không rung.'
        },
        vnTip: 'Không bỏ âm /f/ ở cuối từ (life, off, safe, laugh).',
        words: [
          { w: 'coffee', p: '/ˈkɔːfi/' }, { w: 'phone', p: '/foʊn/' }, { w: 'life', p: '/laɪf/' }, { w: 'laugh', p: '/læf/' },
          { w: 'enough', p: '/ɪˈnʌf/' }, { w: 'office', p: '/ˈɔːfɪs/' }, { w: 'leaf', p: '/liːf/' }, { w: 'safe', p: '/seɪf/' }
        ],
        pairTitle: 'Đối chiếu /f/ vs. /v/',
        pairs: [{ w1: 'fan /fæn/', w2: 'van /væn/' }, { w1: 'leaf /liːf/', w2: 'leave /liːv/' }],
        sentences: [
          { t: 'Frank found four fresh flowers.', p: '/fɹæŋk faʊnd fɔːɹ fɹɛʃ ˈflaʊɚz ↘/' },
          { t: 'She left the office at half past five.', p: '/ʃi lɛft ði‿ʲˈɔːfɪs‿æt hæf pæst faɪv ↘/' }
        ]
      },
      {
        sym: '/v/', word: 'very', ipaWord: '/ˈvɛɹi/', tag: 'Răng-môi rung',
        anatomy: {
          lips: 'Răng cửa trên chạm nhẹ lên mặt trong môi dưới giống âm /f/.',
          tongue: 'Lưỡi thả lỏng ở sàn miệng.',
          jaw: 'Hàm khép nhẹ.',
          air: 'HỮU THANH — đẩy hơi đồng thời làm rung mạnh dây thanh quản.'
        },
        vnTip: 'Luôn chạm răng trên vào môi dưới kể cả khi /v/ đứng cuối từ (love, have, five).',
        words: [
          { w: 'voice', p: '/vɔɪs/' }, { w: 'have', p: '/hæv/' }, { w: 'five', p: '/faɪv/' }, { w: 'movie', p: '/ˈmuːvi/' },
          { w: 'love', p: '/lʌv/' }, { w: 'never', p: '/ˈnɛvɚ/' }, { w: 'travel', p: '/ˈtɹævəl/' }, { w: 'evening', p: '/ˈiːvnɪŋ/' }
        ],
        pairTitle: 'Đối chiếu /v/ vs. /w/ & /f/',
        pairs: [{ w1: 'vine /vaɪn/', w2: 'wine /waɪn/' }, { w1: 'leave /liːv/', w2: 'leaf /liːf/' }],
        sentences: [
          { t: 'Vicky loves five very vivid movies.', p: '/ˈvɪki lʌvz faɪv ˈvɛɹi ˈvɪvɪd ˈmuːviz ↘/' },
          { t: 'We have a wonderful evening view.', p: '/wi hæv‿ə ˈwʌndɚfəl ˈiːvnɪŋ vjuː ↘/' }
        ]
      },
      {
        sym: '/s/', word: 'see', ipaWord: '/siː/', tag: 'Âm xì vô thanh',
        anatomy: {
          lips: 'Khóe miệng hơi giãn ngang nhẹ.',
          tongue: 'Đầu lưỡi đặt gần gờ lợi sau răng trên tạo khe gió hẹp.',
          jaw: 'Hai hàm răng gần khép.',
          air: 'VÔ THANH — thổi luồng hơi sắc; cổ họng không rung.'
        },
        vnTip: 'Âm cuối /s/ quyết định ngữ pháp số nhiều và ngôi thứ 3 — tuyệt đối không bỏ quên.',
        words: [
          { w: 'sun', p: '/sʌn/' }, { w: 'city', p: '/ˈsɪdi/' }, { w: 'nice', p: '/naɪs/' }, { w: 'bus', p: '/bʌs/' },
          { w: 'class', p: '/klæs/' }, { w: 'house', p: '/haʊs/' }, { w: 'science', p: '/ˈsaɪəns/' }, { w: 'listen', p: '/ˈlɪsən/' }
        ],
        pairTitle: 'Đối chiếu /s/ vs. /z/',
        pairs: [{ w1: 'sip /sɪp/', w2: 'zip /zɪp/' }, { w1: 'ice /aɪs/', w2: 'eyes /aɪz/' }],
        sentences: [
          { t: 'Sam saw six silver spoons on the sofa.', p: '/sæm sɔː sɪks ˈsɪlvɚ spuːnz‿ɑːn ðə ˈsoʊfə ↘/' },
          { t: 'This nice house is close to the city.', p: '/ðɪs naɪs haʊs‿ɪz kloʊs tə ðə ˈsɪdi ↘/' }
        ]
      },
      {
        sym: '/z/', word: 'zoo', ipaWord: '/zuː/', tag: 'Âm xì rung cổ',
        anatomy: {
          lips: 'Môi giãn nhẹ giống âm /s/.',
          tongue: 'Giữ nguyên vị trí lưỡi sát gờ lợi trên như /s/.',
          jaw: 'Hai hàm răng gần khép.',
          air: 'HỮU THANH — dây thanh quản rung mạnh tạo tiếng vo ve.'
        },
        vnTip: 'Chữ "s" trong is, was, easy, music, always, dogs, plays đều đọc rung thành /z/.',
        words: [
          { w: 'zero', p: '/ˈzɪɹoʊ/' }, { w: 'easy', p: '/ˈiːzi/' }, { w: 'music', p: '/ˈmjuːzɪk/' }, { w: 'always', p: '/ˈɔːlweɪz/' },
          { w: 'busy', p: '/ˈbɪzi/' }, { w: 'please', p: '/pliːz/' }, { w: 'eyes', p: '/aɪz/' }, { w: 'because', p: '/bɪˈkɔːz/' }
        ],
        pairTitle: 'Đối chiếu /z/ vs. /s/',
        pairs: [{ w1: 'prize /pɹaɪz/', w2: 'price /pɹaɪs/' }, { w1: 'lose /luːz/', w2: 'loose /luːs/' }],
        sentences: [
          { t: 'Zoe always loves easy jazz music.', p: '/ˈzoʊi ˈɔːlweɪz lʌvz ˈiːzi dʒæz ˈmjuːzɪk ↘/' },
          { t: 'Please close your eyes at the zoo.', p: '/pliːz kloʊz jʊɹ‿aɪz‿æt ðə zuː ↘/' }
        ]
      },
      {
        sym: '/ʃ/', word: 'she', ipaWord: '/ʃiː/', tag: 'Gió nặng vô thanh',
        anatomy: {
          lips: 'Chu tròn môi và đẩy về phía trước như ra hiệu "suỵt!".',
          tongue: 'Nâng thân lưỡi gần vòm cứng (lùi sau hơn /s/).',
          jaw: 'Hàm gần khép.',
          air: 'VÔ THANH — đẩy luồng gió dày, êm; cổ họng không rung.'
        },
        vnTip: 'Nếu môi không chu tròn, âm /ʃ/ sẽ biến thành /s/ (she thành see).',
        words: [
          { w: 'shop', p: '/ʃɑːp/' }, { w: 'nation', p: '/ˈneɪʃən/' }, { w: 'fish', p: '/fɪʃ/' }, { w: 'sure', p: '/ʃʊɹ/' },
          { w: 'sugar', p: '/ˈʃʊɡɚ/' }, { w: 'wash', p: '/wɑːʃ/' }, { w: 'English', p: '/ˈɪŋɡlɪʃ/' }, { w: 'special', p: '/ˈspɛʃəl/' }
        ],
        pairTitle: 'Đối chiếu /ʃ/ vs. /s/',
        pairs: [{ w1: 'she /ʃiː/', w2: 'see /siː/' }, { w1: 'short /ʃɔːɹt/', w2: 'sort /sɔːɹt/' }],
        sentences: [
          { t: 'She sells fresh fish at the shore shop.', p: '/ʃi sɛlz fɹɛʃ fɪʃ‿æt ðə ʃɔːɹ ʃɑːp ↘/' },
          { t: 'Sharon washed her special English shirt.', p: '/ˈʃæɹən wɑːʃt hɚ ˈspɛʃəl ˈɪŋɡlɪʃ ʃɝːt ↘/' }
        ]
      },
      {
        sym: '/tʃ/', word: 'check', ipaWord: '/tʃɛk/', tag: 'Bật gió vô thanh',
        anatomy: {
          lips: 'Chu tròn môi về phía trước giống /ʃ/.',
          tongue: 'Đầu lưỡi ấn gờ lợi trên chặn hơi rồi bật nhanh xuống vị trí /ʃ/.',
          jaw: 'Hàm mở nhỏ khi bật.',
          air: 'VÔ THANH — bật hơi mạnh, dứt khoát.'
        },
        vnTip: 'Bật hơi mạnh và chu môi hơn chữ "ch" tiếng Việt; bật rõ cả ở cuối từ (watch, rich).',
        words: [
          { w: 'chair', p: '/tʃɛɹ/' }, { w: 'teacher', p: '/ˈtiːtʃɚ/' }, { w: 'watch', p: '/wɑːtʃ/' }, { w: 'kitchen', p: '/ˈkɪtʃən/' },
          { w: 'lunch', p: '/lʌntʃ/' }, { w: 'picture', p: '/ˈpɪktʃɚ/' }, { w: 'future', p: '/ˈfjuːtʃɚ/' }, { w: 'question', p: '/ˈkwɛstʃən/' }
        ],
        pairTitle: 'Đối chiếu /tʃ/ vs. /dʒ/',
        pairs: [{ w1: 'cheap /tʃiːp/', w2: 'jeep /dʒiːp/' }, { w1: 'rich /ɹɪtʃ/', w2: 'ridge /ɹɪdʒ/' }],
        sentences: [
          { t: 'The teacher checked the watch in the kitchen.', p: '/ðə ˈtiːtʃɚ tʃɛkt ðə wɑːtʃ‿ɪn ðə ˈkɪtʃən ↘/' },
          { t: 'Charles chose cheese for lunch.', p: '/tʃɑːɹlz tʃoʊz tʃiːz fɚ lʌntʃ ↘/' }
        ]
      },
      {
        sym: '/dʒ/', word: 'job', ipaWord: '/dʒɑːb/', tag: 'Bật rung hữu thanh',
        anatomy: {
          lips: 'Chu tròn môi về phía trước giống /tʃ/.',
          tongue: 'Đầu lưỡi chặn hơi ở gờ lợi trên rồi bật xuống vị trí /ʒ/.',
          jaw: 'Hàm mở nhỏ khi bật.',
          air: 'HỮU THANH — dây thanh quản rung mạnh ngay từ khoảnh khắc bật lưỡi.'
        },
        vnTip: 'Phải chặn lưỡi lên lợi và bật có độ rung rõ ràng (job, change, language, page).',
        words: [
          { w: 'just', p: '/dʒʌst/' }, { w: 'change', p: '/tʃeɪndʒ/' }, { w: 'orange', p: '/ˈɔːɹɪndʒ/' }, { w: 'language', p: '/ˈlæŋɡwɪdʒ/' },
          { w: 'enjoy', p: '/ɪnˈdʒɔɪ/' }, { w: 'college', p: '/ˈkɑːlɪdʒ/' }, { w: 'page', p: '/peɪdʒ/' }, { w: 'bridge', p: '/bɹɪdʒ/' }
        ],
        pairTitle: 'Đối chiếu /dʒ/ vs. /j/ (y)',
        pairs: [{ w1: 'jet /dʒɛt/', w2: 'yet /jɛt/' }, { w1: 'juice /dʒuːs/', w2: 'use /juːz/' }],
        sentences: [
          { t: 'George just joined a new language project.', p: '/dʒɔːɹdʒ dʒʌst dʒɔɪnd‿ə nuː ˈlæŋɡwɪdʒ ˈpɹɑːdʒɛkt ↘/' },
          { t: 'Jenny enjoyed fresh orange juice in June.', p: '/ˈdʒɛni‿ʲɪnˈdʒɔɪd fɹɛʃ ˈɔːɹɪndʒ dʒuːs‿ɪn dʒuːn ↘/' }
        ]
      }
    ]
  },
  {
    id: 'ch4', num: 4, icon: 'spellcheck',
    title: 'Đuôi -ED / -S',
    fullTitle: 'Chương 4: Quy tắc phát âm Đuôi -ED và Đuôi -S / -ES',
    desc: 'Quy tắc dựa trên ÂM CUỐI CÙNG (âm thanh, không phải mặt chữ). Có đầy đủ phiên âm cả câu kèm nối âm và hướng ngữ điệu.',
    type: 'rules',
    rules: [
      {
        tag: 'ĐUÔI -ED (1/3)',
        title: 'Đọc là /ɪd/ (thêm 1 âm tiết) — Sau âm /t/ và /d/',
        desc: 'Chỉ khi từ gốc kết thúc bằng âm /t/ hoặc /d/, đuôi -ed mới tách thành một âm tiết riêng là /ɪd/.',
        examples: [
          { text: 'wanted / needed / decided', ipa: '/ˈwɑːntɪd/ • /ˈniːdɪd/ • /dɪˈsaɪdɪd/', note: 'Đều tăng thêm 1 âm tiết /ɪd/' },
          { text: 'started / waited / visited', ipa: '/ˈstɑːɹtɪd/ • /ˈweɪtɪd/ • /ˈvɪzɪtɪd/', note: 'Từ gốc kết thúc bằng /t/ + /ɪd/' },
          { text: 'We waited and decided together.', ipa: '/wi ˈweɪtɪd‿ən dɪˈsaɪdɪd təˈɡɛðɚ ↘/', note: 'Nối âm /d‿ən/, xuống giọng cuối câu' },
          { text: 'She visited us and started early.', ipa: '/ʃi ˈvɪzɪtɪd‿ʌs‿ən ˈstɑːɹtɪd‿ˈɝːli ↘/', note: 'Nối /d‿ʌs/, /s‿ən/, /d‿ɝː/' }
        ]
      },
      {
        tag: 'ĐUÔI -ED (2/3)',
        title: 'Đọc là /t/ (KHÔNG thêm âm tiết) — Sau âm Vô thanh (/p, k, f, s, ʃ, tʃ/)',
        desc: 'Khi âm cuối là Vô thanh (không rung cổ), đuôi -ed nối gọn thành /t/.',
        examples: [
          { text: 'worked / stopped / helped', ipa: '/wɝːkt/ • /stɑːpt/ • /hɛlpt/', note: 'Đọc gọn 1 âm tiết, bật nhẹ /t/' },
          { text: 'watched / washed / laughed', ipa: '/wɑːtʃt/ • /wɑːʃt/ • /læft/', note: 'Sau /tʃ, ʃ, f/ nối liền thành /t/' },
          { text: 'She worked hard and washed the car.', ipa: '/ʃi wɝːkt hɑːɹd‿ən wɑːʃt ðə kɑːɹ ↘/', note: 'work+/t/, wash+/t/, xuống giọng cuối' },
          { text: 'He stopped and helped his friend.', ipa: '/hi stɑːpt‿ən hɛlpt hɪz fɹɛnd ↘/', note: 'Nối /t‿ən/, xuống giọng cuối câu' }
        ]
      },
      {
        tag: 'ĐUÔI -ED (3/3)',
        title: 'Đọc là /d/ (KHÔNG thêm âm tiết) — Sau âm Hữu thanh & Nguyên âm',
        desc: 'Khi từ gốc kết thúc bằng nguyên âm hoặc phụ âm Hữu thanh (/b, g, v, z, m, n, ŋ, l, ɹ, ð, dʒ/), đọc gọn thành /d/.',
        examples: [
          { text: 'played / lived / loved', ipa: '/pleɪd/ • /lɪvd/ • /lʌvd/', note: 'Đọc liền 1 âm tiết, kết thúc /d/' },
          { text: 'called / cleaned / opened', ipa: '/kɔːld/ • /kliːnd/ • /ˈoʊpənd/', note: 'Nối gọn /d/ sau /l, n/' },
          { text: 'He called me and played music.', ipa: '/hi kɔːld mi‿ʲən pleɪd ˈmjuːzɪk ↘/', note: 'call+/d/, play+/d/, xuống giọng cuối' },
          { text: 'They lived here and loved it.', ipa: '/ðeɪ lɪvd hɪɹ‿ən lʌvd‿ɪt ↘/', note: 'Nối /d‿ɪt/ ("love-dit")' }
        ]
      },
      {
        tag: 'ĐUÔI -S/-ES (1/3)',
        title: 'Đọc là /ɪz/ (thêm 1 âm tiết) — Sau âm xuýt (/s, z, ʃ, ʒ, tʃ, dʒ/)',
        desc: 'Sau các âm gió xuýt (-s, -ss, -x, -sh, -ch, -ge, -ce, -ze), đuôi -s/-es tạo thêm 1 âm tiết /ɪz/.',
        examples: [
          { text: 'watches / washes / boxes', ipa: '/ˈwɑːtʃɪz/ • /ˈwɑːʃɪz/ • /ˈbɑːksɪz/', note: 'Đều có 2 âm tiết, kết thúc /ɪz/' },
          { text: 'changes / buses / bridges', ipa: '/ˈtʃeɪndʒɪz/ • /ˈbʌsɪz/ • /ˈbɹɪdʒɪz/', note: 'Thêm 1 âm tiết /ɪz/ rõ ràng' },
          { text: 'She washes dishes and watches movies.', ipa: '/ʃi ˈwɑːʃɪz ˈdɪʃɪz‿ən ˈwɑːtʃɪz ˈmuːviz ↘/', note: 'washes/dishes/watches = /ɪz/, movies = /z/' }
        ]
      },
      {
        tag: 'ĐUÔI -S/-ES (2/3)',
        title: 'Đọc là /s/ (vô thanh) — Sau âm Vô thanh (/p, t, k, f, θ/)',
        desc: 'Mẹo nhớ: "Thời Phong Kiến Phương Tây" (/t, f, k, p, θ/) → đuôi -s đọc là /s/ sắc gọn.',
        examples: [
          { text: 'stops / cats / books / laughs', ipa: '/stɑːps/ • /kæts/ • /bʊks/ • /læfs/', note: 'Không rung cổ ở âm /s/ cuối' },
          { text: 'He puts three books on the desks.', ipa: '/hi pʊts θɹiː bʊks‿ɑːn ðə dɛsks ↘/', note: 'Nối /ks‿ɑːn/, xuống giọng cuối câu' }
        ]
      },
      {
        tag: 'ĐUÔI -S/-ES (3/3)',
        title: 'Đọc là /z/ (hữu thanh rung cổ) — Sau nguyên âm & phụ âm Hữu thanh',
        desc: 'Tất cả các trường hợp còn lại đọc rung thành /z/.',
        examples: [
          { text: 'dogs / plays / loves / cars', ipa: '/dɔːɡz/ • /pleɪz/ • /lʌvz/ • /kɑːɹz/', note: 'Rung cổ họng ở âm /z/ cuối' },
          { text: 'My friends love dogs and movies.', ipa: '/maɪ fɹɛndz lʌv dɔːɡz‿ən ˈmuːviz ↘/', note: 'Nối /z‿ən/, xuống giọng cuối câu' }
        ]
      }
    ]
  },
  {
    id: 'ch5', num: 5, icon: 'bolt',
    title: 'Biến âm Mỹ',
    fullTitle: 'Chương 5: Quy tắc Biến âm đặc trưng của người Mỹ',
    desc: 'Cách người Mỹ xử lý âm /t/ theo trọng âm (Flap T, Silent T, Glottal Stop) và hiện tượng đồng hóa âm.',
    type: 'rules',
    rules: [
      {
        tag: 'FLAP T',
        title: '1. Flap T — Âm /t/ kẹp giữa hai nguyên âm biến thành /d/ nhẹ',
        desc: 'Khi "t/tt" giữa 2 nguyên âm và âm tiết sau không nhấn trọng âm, lưỡi vỗ nhanh lên gờ lợi thành /d/ lướt.',
        examples: [
          { text: 'water / better / city / little', ipa: '/ˈwɔːdɚ/ • /ˈbɛdɚ/ • /ˈsɪdi/ • /ˈlɪdəl/', note: 'Đọc lướt như wa-der, be-der, ci-dy' },
          { text: 'What a good idea!', ipa: '/ˈwʌdə ɡʊd‿aɪˈdiːə ↘/', note: 'What+a nối thành "wa-da", good+idea nối /d‿aɪ/' },
          { text: 'Get a bottle of water.', ipa: '/ˈɡɛdə ˈbɑːdəl‿əv ˈwɔːdɚ ↘/', note: '3 vị trí Flap T liên tiếp trong 1 câu' }
        ]
      },
      {
        tag: 'SILENT T',
        title: '2. Silent T sau âm N — Nuốt âm /t/ khi đứng sau /n/',
        desc: 'Cụm "nt" đứng sau nguyên âm nhấn trọng âm và trước nguyên âm không nhấn thường lược bỏ /t/.',
        examples: [
          { text: 'internet / twenty / center', ipa: '/ˈɪnɚnɛt/ • /ˈtwɛni/ • /ˈsɛnɚ/', note: 'Nghe như inner-net, twenny, senner' },
          { text: 'I have an interview at twenty.', ipa: '/aɪ hæv‿ən‿ˈɪnɚvjuː‿ʷæt ˈtwɛni ↘/', note: 'interview -> inner-view, twenty -> twenny' }
        ]
      },
      {
        tag: 'GLOTTAL STOP',
        title: '3. Glottal Stop — Chặn hơi ở cổ họng trước /ən/',
        desc: 'Trước các đuôi -tain, -ton, -tten, chặn hơi nhanh ở thanh quản rồi bật thẳng ra /n/.',
        examples: [
          { text: 'mountain / button / written', ipa: '/ˈmaʊnʔn̩/ • /ˈbʌʔn̩/ • /ˈɹɪʔn̩/', note: 'Không bật lưỡi chữ T, chặn nhanh ở cổ' },
          { text: 'It is an important mountain.', ipa: '/ɪd‿ɪz‿ən‿ɪmˈpɔːɹʔn̩t ˈmaʊnʔn̩ ↘/', note: 'Nối /d‿ɪz‿ən‿ɪm/ + Glottal Stop' }
        ]
      },
      {
        tag: 'ĐỒNG HÓA ÂM',
        title: '4. Biến âm cụm T+Y → /tʃ/ và D+Y → /dʒ/',
        desc: 'Khi từ kết thúc bằng /t/ hoặc /d/ đứng ngay trước "you / your", chúng hòa quyện tự nhiên.',
        examples: [
          { text: 'Nice to meet you!', ipa: '/naɪs tə ˈmiːtʃu ↘/', note: 'meet + you → /miːtʃu/ ("mee-chu"), xuống giọng' },
          { text: 'Did you get your ticket?', ipa: '/ˈdɪdʒu ɡɛtʃɚ ˈtɪkɪt ↗/', note: 'did+you → /dɪdʒu/, get+your → /ɡɛtʃɚ/, lên giọng Yes/No' }
        ]
      }
    ]
  },
  {
    id: 'ch6', num: 6, icon: 'equalizer',
    title: 'Trọng âm & Giọng',
    fullTitle: 'Chương 6: Trọng âm từ, Giảm âm & Ngữ điệu câu (Stress & Intonation)',
    desc: 'Tất cả ví dụ đều có phiên âm đầy đủ cả câu kèm mũi tên chỉ hướng lên giọng (↗) và xuống giọng (↘).',
    type: 'rules',
    rules: [
      {
        tag: 'TRỌNG ÂM TỪ',
        title: '1. Nhấn Cao - Dài - Rõ ở âm tiết trọng âm, giảm âm còn lại thành /ə/',
        desc: 'Âm tiết mang dấu trọng âm (ˈ) đọc cao độ hơn và dài hơn; các âm tiết không nhấn lướt nhẹ.',
        examples: [
          { text: 'I love photography and economy.', ipa: '/aɪ lʌv fəˈtɑːɡɹəfi‿ʲən‿ɪˈkɑːnəmi ↘/', note: 'Nhấn TO trong pho-TO-graphy, CO trong e-CO-nomy; xuống giọng cuối ↘' },
          { text: 'This information is for development.', ipa: '/ðɪs‿ˌɪnfɚˈmeɪʃən‿ɪz fɚ dɪˈvɛləpmənt ↘/', note: 'Nhấn MAY (infor-MA-tion) và VE (de-VE-lopment); xuống giọng ↘' }
        ]
      },
      {
        tag: 'GIẢM ÂM',
        title: '2. Giảm âm Từ chức năng (to, for, and, can, of)',
        desc: 'Từ nội dung (danh, động, tính, trạng) đọc rõ; từ nối ngắn đọc lướt nhanh để giữ đúng nhịp tiếng Anh Mỹ.',
        examples: [
          { text: 'I want to go to the store.', ipa: '/aɪ ˈwɑːnə ɡoʊ tə ðə stɔːɹ ↘/', note: '"want to" → /ˈwɑːnə/, "to" → /tə/, xuống giọng ↘' },
          { text: 'This gift is for you and me.', ipa: '/ðɪs ɡɪft‿ɪz fɚ ju‿ʷən miː ↘/', note: '"for" → /fɚ/, "and" → /ən/, nối /t‿ɪz/ & /u‿ʷən/' },
          { text: 'I can do it for you today.', ipa: '/aɪ kən ˈduː‿ʷɪt fɚ ju təˈdeɪ ↘/', note: '"can" khẳng định giảm còn /kən/, xuống giọng ↘' }
        ]
      },
      {
        tag: 'NGỮ ĐIỆU',
        title: '3. Quy tắc Lên giọng (↗) & Xuống giọng (↘)',
        desc: 'Câu hỏi Yes/No lên giọng ở từ cuối (↗). Câu hỏi WH- và câu trần thuật xuống giọng ở từ cuối (↘).',
        examples: [
          { text: 'Where do you live?', ipa: '/wɛɹ də ju lɪv ↘/', note: 'Câu hỏi WH- luôn XUỐNG GIỌNG ↘ ở "live"' },
          { text: 'Do you like hot coffee?', ipa: '/də ju laɪk hɑːt ˈkɔːfi ↗/', note: 'Câu hỏi Yes/No luôn LÊN GIỌNG ↗ ở "coffee"' },
          { text: 'Are you ready to start now?', ipa: '/ɑːɹ ju ˈɹɛdi tə stɑːɹt naʊ ↗/', note: 'Câu hỏi Yes/No LÊN GIỌNG ↗ ở "now"' },
          { text: 'I bought apples, bananas, and milk.', ipa: '/aɪ bɔːt‿ˈæpəlz ↗, bəˈnænəz ↗, ən mɪlk ↘/', note: 'Liệt kê: Lên ↗ ở apples & bananas, Xuống ↘ ở milk' }
        ]
      }
    ]
  },
  {
    id: 'ch7', num: 7, icon: 'link',
    title: 'Nối âm',
    fullTitle: 'Chương 7: Nghệ thuật Nối âm tự nhiên (Connected Speech)',
    desc: 'Phiên âm đầy đủ của từng câu kèm ký hiệu nối âm (‿) để bạn thấy chính xác vị trí kết nối liền mạch.',
    type: 'rules',
    rules: [
      {
        tag: 'C ‿ V',
        title: '1. Phụ âm nối Nguyên âm (Consonant ‿ Vowel)',
        desc: 'Chuyển phụ âm cuối của từ trước sang làm phụ âm đầu của từ tiếp theo.',
        examples: [
          { text: 'Pick it up right away.', ipa: '/pɪk‿ɪd‿ʌp ɹaɪd‿əˈweɪ ↘/', note: 'Đọc liền như "pi-ki-dup rai-da-way"' },
          { text: 'Turn off the light and check in.', ipa: '/tɝːn‿ɔːf ðə laɪd‿ən tʃɛk‿ɪn ↘/', note: 'Nối /n‿ɔːf/, /d‿ən/, /k‿ɪn/' },
          { text: 'She ate an apple at eight.', ipa: '/ʃi‿ʲeɪd‿ən‿ˈæpəl‿əd‿eɪt ↘/', note: 'Nối liền 5 chỗ liên tiếp: "she-yei-da-napple-a-deight"' },
          { text: 'Can I come in and sit on it?', ipa: '/kæn‿aɪ kʌm‿ɪn‿ən sɪd‿ɑːn‿ɪt ↗/', note: 'Câu hỏi Yes/No lên giọng ↗ + nối âm liên hoàn' }
        ]
      },
      {
        tag: 'C ‿ C',
        title: '2. Phụ âm giống nhau gặp nhau (Consonant ‿ Consonant)',
        desc: 'Giữ khẩu hình phụ âm đầu lâu hơn nửa nhịp rồi bật một lần duy nhất.',
        examples: [
          { text: 'Please stop pushing the door.', ipa: '/pliːz stɑːp‿pʊʃɪŋ ðə dɔːɹ ↘/', note: 'Nối /p‿p/: giữ môi ở P rồi bật 1 lần' },
          { text: 'Have a good day at the bus stop.', ipa: '/hæv‿ə ɡʊd‿deɪ‿ʲæt ðə bʌs‿stɑːp ↘/', note: 'Nối /d‿d/ (good day) và /s‿s/ (bus stop)' },
          { text: 'I need a cup of black coffee.', ipa: '/aɪ niːd‿ə kʌp‿əv blæk‿ˈkɔːfi ↘/', note: 'Nối /k‿k/ trong black coffee' }
        ]
      },
      {
        tag: 'V ‿ V',
        title: '3. Nguyên âm nối Nguyên âm (Thêm âm đệm ‿ʷ hoặc ‿ʲ)',
        desc: 'Sau nguyên âm tròn (/uː, oʊ, aʊ/) chèn nhẹ ‿ʷ; sau nguyên âm dẹt (/iː, eɪ, aɪ/) chèn nhẹ ‿ʲ.',
        examples: [
          { text: 'Let\'s go out and do it now.', ipa: '/lɛts ɡoʊ‿ʷaʊd‿ən duː‿ʷɪt naʊ ↘/', note: 'Chèn /w/: "go-wout", "do-wit"' },
          { text: 'Who is going to open it?', ipa: '/huː‿ʷɪz ˈɡoʊɪŋ tuː‿ʷˈoʊpən‿ɪt ↘/', note: 'Chèn /w/: "who-wiz", "to-wopen-nit", câu hỏi WH- xuống giọng ↘' },
          { text: 'I agree that we see it clearly.', ipa: '/aɪ‿ʲəˈɡɹiː ðæt wi siː‿ʲɪt ˈklɪɹli ↘/', note: 'Chèn /j/: "I-yagree", "see-yit"' },
          { text: 'Say it again, please.', ipa: '/seɪ‿ʲɪd‿əˈɡɛn ↗, pliːz ↘/', note: 'Chèn /j/: "say-yi-da-gain"' }
        ]
      }
    ]
  }
];
