// ==========================================
// 1. DỮ LIỆU LỘ TRÌNH 8 CHƯƠNG PHÁT ÂM TIẾNG ANH MỸ
// ==========================================
const SPELLING_PATTERNS = {"/iː/": [{"pat": "ee", "ex": ["see", "green", "meet", "sheep"]}, {"pat": "ea", "ex": ["eat", "beach", "speak", "leave"]}, {"pat": "e + C + e", "ex": ["these", "scene", "complete"]}, {"pat": "ie / ei", "ex": ["piece", "believe", "receive"]}, {"pat": "-ique", "ex": ["unique", "technique", "boutique"]}, {"pat": "i (từ mượn)", "ex": ["police", "pizza", "machine"]}, {"pat": "-y / -ey", "ex": ["happy", "busy", "key", "money"]}, {"pat": "e (âm tiết mở)", "ex": ["he", "she", "we", "me"]}], "/ɪ/": [{"pat": "i", "ex": ["sit", "big", "ship", "live"]}, {"pat": "y (giữa từ)", "ex": ["gym", "system", "rhythm"]}, {"pat": "ui", "ex": ["build", "guitar", "quick"]}, {"pat": "u / o / e (đặc biệt)", "ex": ["busy", "women", "pretty", "English"]}], "/ɛ/": [{"pat": "e", "ex": ["bed", "red", "check", "better"]}, {"pat": "ea (ngắn)", "ex": ["bread", "head", "weather", "ready"]}, {"pat": "ai / ay / a", "ex": ["said", "says", "any", "many", "again"]}, {"pat": "ie", "ex": ["friend"]}], "/æ/": [{"pat": "a", "ex": ["cat", "black", "apple", "happy", "family"]}, {"pat": "au (hiếm)", "ex": ["laugh", "aunt"]}], "/ɑː/": [{"pat": "o", "ex": ["hot", "stop", "job", "doctor", "problem"]}, {"pat": "a", "ex": ["father", "watch", "want"]}, {"pat": "al", "ex": ["calm", "palm"]}], "/ɔː/": [{"pat": "aw", "ex": ["law", "saw", "draw"]}, {"pat": "au / augh", "ex": ["caught", "daughter", "autumn"]}, {"pat": "al / all", "ex": ["call", "talk", "walk", "small", "always"]}, {"pat": "ough", "ex": ["bought", "thought", "brought"]}, {"pat": "o (trước g/f/ng)", "ex": ["dog", "coffee", "long", "water"]}], "/ʌ/": [{"pat": "u", "ex": ["cup", "sun", "bus", "luck", "run"]}, {"pat": "o", "ex": ["love", "money", "mother", "brother", "come"]}, {"pat": "ou", "ex": ["country", "young", "enough", "touch"]}, {"pat": "oo (hiếm)", "ex": ["blood", "flood"]}], "/ə/": [{"pat": "a (không nhấn)", "ex": ["about", "banana", "sofa", "away"]}, {"pat": "e (không nhấn)", "ex": ["problem", "open", "system"]}, {"pat": "o (không nhấn)", "ex": ["today", "police", "memory"]}, {"pat": "u (không nhấn)", "ex": ["support", "supply", "focus"]}, {"pat": "i (không nhấn)", "ex": ["family", "pencil", "possible"]}], "/ɝː/": [{"pat": "ir", "ex": ["bird", "first", "girl", "shirt"]}, {"pat": "ur", "ex": ["turn", "nurse", "purple", "hurt"]}, {"pat": "er (nhấn)", "ex": ["her", "person", "term", "serve"]}, {"pat": "ear + C", "ex": ["learn", "early", "heard", "earth"]}, {"pat": "wor-", "ex": ["work", "world", "word", "worry"]}], "/ɚ/": [{"pat": "-er", "ex": ["teacher", "water", "mother", "paper"]}, {"pat": "-or", "ex": ["doctor", "actor", "color"]}, {"pat": "-ar", "ex": ["dollar", "sugar", "grammar"]}, {"pat": "-ure", "ex": ["picture", "future", "nature"]}], "/ʊ/": [{"pat": "oo (ngắn)", "ex": ["book", "good", "look", "foot", "cook"]}, {"pat": "u", "ex": ["put", "push", "full", "sugar", "pull"]}, {"pat": "oul", "ex": ["could", "should", "would"]}, {"pat": "o (hiếm)", "ex": ["woman", "wolf"]}], "/uː/": [{"pat": "oo (dài)", "ex": ["food", "school", "cool", "moon"]}, {"pat": "u + C + e", "ex": ["rule", "June", "tune", "cute"]}, {"pat": "ue / ui", "ex": ["blue", "true", "fruit", "juice", "suit"]}, {"pat": "ew", "ex": ["new", "knew", "flew"]}, {"pat": "ou", "ex": ["group", "soup", "you"]}, {"pat": "o", "ex": ["do", "to", "move", "who"]}], "/eɪ/": [{"pat": "a + C + e", "ex": ["name", "make", "place", "late", "cake"]}, {"pat": "ai", "ex": ["rain", "wait", "train", "pain"]}, {"pat": "ay", "ex": ["day", "play", "say", "today"]}, {"pat": "ea (đặc biệt)", "ex": ["great", "break", "steak"]}, {"pat": "ei / ey", "ex": ["eight", "weight", "they", "obey"]}], "/oʊ/": [{"pat": "o + C + e", "ex": ["home", "phone", "close", "note"]}, {"pat": "oa", "ex": ["boat", "coat", "road", "soap"]}, {"pat": "ow", "ex": ["know", "show", "slow", "window"]}, {"pat": "o (cuối / trước ld)", "ex": ["go", "no", "so", "cold", "old"]}, {"pat": "oe", "ex": ["toe", "goes"]}], "/aɪ/": [{"pat": "i + C + e", "ex": ["time", "like", "smile", "drive", "nice"]}, {"pat": "igh", "ex": ["night", "right", "light", "high"]}, {"pat": "y / uy", "ex": ["my", "try", "fly", "buy"]}, {"pat": "ie", "ex": ["pie", "tie", "lie"]}, {"pat": "i (trước nd/ld)", "ex": ["find", "mind", "child"]}], "/aʊ/": [{"pat": "ou", "ex": ["out", "house", "sound", "around", "cloud"]}, {"pat": "ow", "ex": ["now", "down", "town", "flower", "how"]}], "/ɔɪ/": [{"pat": "oi", "ex": ["voice", "choice", "noise", "point", "oil"]}, {"pat": "oy", "ex": ["boy", "enjoy", "toy", "joyful"]}], "/θ/": [{"pat": "th (đầu từ nội dung)", "ex": ["think", "three", "thank", "thick"]}, {"pat": "th (cuối từ)", "ex": ["mouth", "month", "both", "earth"]}, {"pat": "th (giữa từ)", "ex": ["healthy", "nothing", "athlete"]}], "/ð/": [{"pat": "th (từ chức năng)", "ex": ["the", "this", "that", "they", "there"]}, {"pat": "th (giữa 2 nguyên âm)", "ex": ["mother", "father", "weather", "together"]}, {"pat": "-the (cuối từ)", "ex": ["breathe", "bathe", "smooth"]}], "/ɹ/": [{"pat": "r", "ex": ["red", "right", "around", "car"]}, {"pat": "rr", "ex": ["sorry", "carry", "tomorrow"]}, {"pat": "wr- (w câm)", "ex": ["write", "wrong", "wrap"]}], "/l/": [{"pat": "l (đầu từ)", "ex": ["light", "love", "look", "late"]}, {"pat": "ll", "ex": ["call", "small", "tell", "bell"]}, {"pat": "-le / -al", "ex": ["table", "people", "little", "local"]}], "/p/": [{"pat": "p", "ex": ["pen", "paper", "stop", "cup"]}, {"pat": "pp", "ex": ["apple", "happy", "happen"]}], "/t/": [{"pat": "t", "ex": ["time", "table", "take", "today"]}, {"pat": "tt", "ex": ["better", "matter", "bottle"]}, {"pat": "-ed (sau vô thanh)", "ex": ["worked", "stopped", "washed"]}], "/k/": [{"pat": "k", "ex": ["key", "book", "work", "kitchen"]}, {"pat": "c (trước a/o/u)", "ex": ["cat", "coffee", "cold", "cup"]}, {"pat": "ck", "ex": ["black", "check", "clock", "back"]}, {"pat": "ch (gốc Hy Lạp)", "ex": ["school", "stomach", "headache"]}, {"pat": "qu (/kw/)", "ex": ["question", "quick", "quite"]}], "/f/": [{"pat": "f", "ex": ["five", "life", "safe", "find"]}, {"pat": "ff", "ex": ["coffee", "office", "off"]}, {"pat": "ph", "ex": ["phone", "photo", "elephant"]}, {"pat": "gh (cuối từ)", "ex": ["laugh", "enough", "tough"]}], "/v/": [{"pat": "v", "ex": ["very", "voice", "travel", "never"]}, {"pat": "-ve", "ex": ["have", "love", "five", "leave"]}, {"pat": "f (đặc biệt)", "ex": ["of"]}], "/s/": [{"pat": "s", "ex": ["sun", "sit", "bus", "stop"]}, {"pat": "ss", "ex": ["class", "glass", "miss"]}, {"pat": "c (trước e/i/y)", "ex": ["city", "nice", "center", "face"]}, {"pat": "sc", "ex": ["science", "scene"]}, {"pat": "-ce / -se", "ex": ["house", "piece", "ice", "rice"]}], "/z/": [{"pat": "z / zz", "ex": ["zoo", "zero", "jazz", "buzz"]}, {"pat": "s (giữa 2 nguyên âm)", "ex": ["easy", "music", "busy", "rose"]}, {"pat": "-se", "ex": ["please", "close", "because"]}, {"pat": "-s (sau hữu thanh)", "ex": ["dogs", "plays", "eyes", "loves"]}], "/ʃ/": [{"pat": "sh", "ex": ["she", "shop", "fish", "wash"]}, {"pat": "-tion", "ex": ["nation", "station", "information"]}, {"pat": "-sion", "ex": ["mission", "discussion", "session"]}, {"pat": "-cial / -tial", "ex": ["special", "social", "essential"]}, {"pat": "su / ssu", "ex": ["sure", "sugar", "tissue"]}, {"pat": "ch (gốc Pháp)", "ex": ["chef", "machine", "champagne"]}], "/tʃ/": [{"pat": "ch", "ex": ["check", "chair", "teacher", "lunch"]}, {"pat": "tch", "ex": ["watch", "kitchen", "catch"]}, {"pat": "-ture", "ex": ["picture", "future", "nature"]}, {"pat": "ti (sau s)", "ex": ["question", "suggestion"]}], "/dʒ/": [{"pat": "j", "ex": ["job", "just", "enjoy", "juice"]}, {"pat": "g (trước e/i/y)", "ex": ["giant", "gym", "energy", "general"]}, {"pat": "-ge / -dge", "ex": ["change", "page", "language", "bridge", "college"]}, {"pat": "du", "ex": ["education", "graduate"]}], "/w/": [{"pat": "w", "ex": ["water", "work", "window", "weather"]}, {"pat": "wh", "ex": ["what", "where", "when", "white"]}, {"pat": "qu (/kw/)", "ex": ["quick", "question", "quite"]}, {"pat": "o (đặc biệt)", "ex": ["one", "once"]}], "/ŋ/": [{"pat": "-ng (cuối từ)", "ex": ["sing", "long", "morning", "thing"]}, {"pat": "-ing", "ex": ["going", "working", "listening", "speaking"]}, {"pat": "n (trước k / c)", "ex": ["think", "thank", "drink", "bank", "uncle"]}]};

const SOUND_EXTRA_PRACTICE = {"/iː/": {"phrases": [{"t": "green tea", "p": "/ɡɹiːn tiː/"}, {"t": "meet me at three", "p": "/miːt mi‿ʲæt θɹiː/"}, {"t": "speak freely", "p": "/spiːk ˈfɹiːli/"}, {"t": "a unique machine", "p": "/ə juˈniːk məˈʃiːn/"}], "sentences": [{"t": "I believe we need to complete this scene.", "p": "/aɪ bɪˈliːv wi niːd tə kəmˈpliːt ðɪs siːn ↘/"}, {"t": "She received a piece of pizza near the boutique.", "p": "/ʃi ɹɪˈsiːvd‿ə piːs‿əv ˈpiːtsə nɪɹ ðə buːˈtiːk ↘/"}]}, "/ɪ/": {"phrases": [{"t": "big city", "p": "/bɪɡ ˈsɪdi/"}, {"t": "quick dinner", "p": "/kwɪk ˈdɪnɚ/"}, {"t": "busy kitchen", "p": "/ˈbɪzi ˈkɪtʃən/"}, {"t": "English rhythm", "p": "/ˈɪŋɡlɪʃ ˈɹɪðəm/"}], "sentences": [{"t": "Six busy women visited the gym for a minute.", "p": "/sɪks ˈbɪzi ˈwɪmɪn ˈvɪzɪdɪd ðə dʒɪm fɚ‿ə ˈmɪnɪt ↘/"}, {"t": "Bill built a quick guitar system in his room.", "p": "/bɪl bɪlt‿ə kwɪk ɡɪˈtɑːɹ ˈsɪstəm‿ɪn hɪz ɹuːm ↘/"}]}, "/ɛ/": {"phrases": [{"t": "fresh bread", "p": "/fɹɛʃ bɹɛd/"}, {"t": "best friend", "p": "/bɛst fɹɛnd/"}, {"t": "get ready", "p": "/ɡɛt ˈɹɛdi/"}, {"t": "check the weather", "p": "/tʃɛk ðə ˈwɛðɚ/"}], "sentences": [{"t": "Ted says the weather will get better again.", "p": "/tɛd sɛz ðə ˈwɛðɚ wɪl ɡɛt ˈbɛdɚ‿əˈɡɛn ↘/"}, {"t": "Many friends ate fresh bread on the red bed.", "p": "/ˈmɛni fɹɛndz‿eɪt fɹɛʃ bɹɛd‿ɑːn ðə ɹɛd bɛd ↘/"}]}, "/æ/": {"phrases": [{"t": "black bag", "p": "/blæk bæɡ/"}, {"t": "happy family", "p": "/ˈhæpi ˈfæməli/"}, {"t": "a bad habit", "p": "/ə bæd ˈhæbɪt/"}, {"t": "red apple", "p": "/ɹɛd‿ˈæpəl/"}], "sentences": [{"t": "My aunt laughed at the funny black cat.", "p": "/maɪ ænt læft‿æt ðə ˈfʌni blæk kæt ↘/"}, {"t": "It does not matter if we pack an extra bag.", "p": "/ɪt ˈdʌzənt ˈmædɚ‿ɪf wi pæk‿ən‿ˈɛkstɹə bæɡ ↘/"}]}, "/ɑː/": {"phrases": [{"t": "hot coffee", "p": "/hɑːt ˈkɔːfi/"}, {"t": "stop the clock", "p": "/stɑːp ðə klɑːk/"}, {"t": "a calm father", "p": "/ə kɑːm ˈfɑːðɚ/"}, {"t": "common problem", "p": "/ˈkɑːmən ˈpɹɑːbləm/"}], "sentences": [{"t": "My father wants to watch the clock on the wall.", "p": "/maɪ ˈfɑːðɚ wɑːnts tə wɑːtʃ ðə klɑːk‿ɑːn ðə wɔːl ↘/"}, {"t": "Bob dropped a hot bottle at his new job.", "p": "/bɑːb dɹɑːpt‿ə hɑːt ˈbɑːdəl‿æt hɪz nuː dʒɑːb ↘/"}]}, "/ɔː/": {"phrases": [{"t": "long walk", "p": "/lɔːŋ wɔːk/"}, {"t": "small dog", "p": "/smɔːl dɔːɡ/"}, {"t": "warm coffee", "p": "/wɔːɹm ˈkɔːfi/"}, {"t": "call the office", "p": "/kɔːl ði‿ʲˈɔːfɪs/"}], "sentences": [{"t": "I saw a tall man draw in the autumn hall.", "p": "/aɪ sɔː‿ʷə tɔːl mæn dɹɔː‿ʷɪn ði‿ʲˈɔːdəm hɔːl ↘/"}, {"t": "She thought she brought enough water for all of us.", "p": "/ʃi θɔːt ʃi bɹɔːt‿ɪˈnʌf ˈwɔːdɚ fɚ‿ɔːl‿əv‿ʌs ↘/"}]}, "/ʌ/": {"phrases": [{"t": "good luck", "p": "/ɡʊd lʌk/"}, {"t": "sunny country", "p": "/ˈsʌni ˈkʌntɹi/"}, {"t": "enough money", "p": "/ɪˈnʌf ˈmʌni/"}, {"t": "young brother", "p": "/jʌŋ ˈbɹʌðɚ/"}], "sentences": [{"t": "My mother took the bus in the hot sun.", "p": "/maɪ ˈmʌðɚ tʊk ðə bʌs‿ɪn ðə hɑːt sʌn ↘/"}, {"t": "Do not touch the muddy flood water.", "p": "/doʊnt tʌtʃ ðə ˈmʌdi flʌd ˈwɔːdɚ ↘/"}]}, "/ə/": {"phrases": [{"t": "about a banana", "p": "/əˈbaʊd‿ə bəˈnænə/"}, {"t": "a local police", "p": "/ə ˈloʊkəl pəˈliːs/"}, {"t": "open the camera", "p": "/ˈoʊpən ðə ˈkæmɚə/"}, {"t": "support the system", "p": "/səˈpɔːɹt ðə ˈsɪstəm/"}], "sentences": [{"t": "Please put the pencil away on the sofa.", "p": "/pliːz pʊt ðə ˈpɛnsəl‿əˈweɪ‿ʲɑːn ðə ˈsoʊfə ↘/"}, {"t": "It is possible to focus on your memory today.", "p": "/ɪt‿ɪz ˈpɑːsəbəl tə ˈfoʊkəs‿ɑːn jʊɹ ˈmɛməɹi təˈdeɪ ↘/"}]}, "/ɝː/": {"phrases": [{"t": "first turn", "p": "/fɝːst tɝːn/"}, {"t": "purple shirt", "p": "/ˈpɝːpəl ʃɝːt/"}, {"t": "early morning work", "p": "/ˈɝːli ˈmɔːɹnɪŋ wɝːk/"}, {"t": "around the world", "p": "/əˈɹaʊnd ðə wɝːld/"}], "sentences": [{"t": "Do not worry if the first term is hard to learn.", "p": "/doʊnt ˈwɝːi‿ʲɪf ðə fɝːst tɝːm‿ɪz hɑːɹd tə lɝːn ↘/"}, {"t": "The young girl served water to the hurt person.", "p": "/ðə jʌŋ ɡɝːl sɝːvd ˈwɔːdɚ tə ðə hɝːt ˈpɝːsən ↘/"}]}, "/ɚ/": {"phrases": [{"t": "better paper", "p": "/ˈbɛdɚ ˈpeɪpɚ/"}, {"t": "warm summer dinner", "p": "/wɔːɹm ˈsʌmɚ ˈdɪnɚ/"}, {"t": "a dollar for sugar", "p": "/ə ˈdɑːlɚ fɚ ˈʃʊɡɚ/"}, {"t": "nature picture", "p": "/ˈneɪtʃɚ ˈpɪktʃɚ/"}], "sentences": [{"t": "The actor and doctor talked about English grammar.", "p": "/ði‿ʲˈæktɚ‿ən ˈdɑːktɚ tɔːkt‿əˈbaʊd‿ˈɪŋɡlɪʃ ˈɡɹæmɚ ↘/"}, {"t": "Her mother painted a bright color picture of nature.", "p": "/hɚ ˈmʌðɚ ˈpeɪntɪd‿ə bɹaɪt ˈkʌlɚ ˈpɪktʃɚ‿əv ˈneɪtʃɚ ↘/"}]}, "/ʊ/": {"phrases": [{"t": "good book", "p": "/ɡʊd bʊk/"}, {"t": "full of sugar", "p": "/fʊl‿əv ˈʃʊɡɚ/"}, {"t": "push and pull", "p": "/pʊʃ‿ən pʊl/"}, {"t": "look at the foot", "p": "/lʊk‿æt ðə fʊt/"}], "sentences": [{"t": "You should look at how that woman cooks.", "p": "/ju ʃʊd lʊk‿æt haʊ ðæt ˈwʊmən kʊks ↘/"}, {"t": "He could push the door or pull it open.", "p": "/hi kʊd pʊʃ ðə dɔːɹ‿ɔːɹ pʊl‿ɪd‿ˈoʊpən ↘/"}]}, "/uː/": {"phrases": [{"t": "blue moon", "p": "/bluː muːn/"}, {"t": "fruit juice", "p": "/fɹuːt dʒuːs/"}, {"t": "new blue suit", "p": "/nuː bluː suːt/"}, {"t": "cool school group", "p": "/kuːl skuːl ɡɹuːp/"}], "sentences": [{"t": "Who knew the birds flew over the blue moon in June?", "p": "/huː nuː ðə bɝːdz fluː‿ʷˈoʊvɚ ðə bluː muːn‿ɪn dʒuːn ↘/"}, {"t": "It is true that you can choose soup or fruit juice.", "p": "/ɪts tɹuː ðæt ju kən tʃuːz suːp‿ɔːɹ fɹuːt dʒuːs ↘/"}]}, "/eɪ/": {"phrases": [{"t": "rainy day", "p": "/ˈɹeɪni deɪ/"}, {"t": "great steak", "p": "/ɡɹeɪt steɪk/"}, {"t": "wait at the station", "p": "/weɪt‿æt ðə ˈsteɪʃən/"}, {"t": "make a change", "p": "/meɪk‿ə tʃeɪndʒ/"}], "sentences": [{"t": "They took a break at eight and ate great steak.", "p": "/ðeɪ tʊk‿ə bɹeɪk‿əd‿eɪt‿ən‿eɪt ɡɹeɪt steɪk ↘/"}, {"t": "Say your name and obey the rule at this place.", "p": "/seɪ jʊɹ neɪm‿ən‿oʊˈbeɪ ðə ɹuːl‿æt ðɪs pleɪs ↘/"}]}, "/oʊ/": {"phrases": [{"t": "go home", "p": "/ɡoʊ hoʊm/"}, {"t": "cold soap", "p": "/koʊld soʊp/"}, {"t": "open window", "p": "/ˈoʊpən ˈwɪndoʊ/"}, {"t": "slow boat on the road", "p": "/sloʊ boʊt‿ɑːn ðə ɹoʊd/"}], "sentences": [{"t": "He goes slowly down the old road in his warm coat.", "p": "/hi ɡoʊz ˈsloʊli daʊn ði‿ʲoʊld ɹoʊd‿ɪn hɪz wɔːɹm koʊt ↘/"}, {"t": "Show me the note on your phone before you go.", "p": "/ʃoʊ mi ðə noʊt‿ɑːn jʊɹ foʊn bɪˈfɔːɹ ju ɡoʊ ↘/"}]}, "/aɪ/": {"phrases": [{"t": "bright night", "p": "/bɹaɪt naɪt/"}, {"t": "nice smile", "p": "/naɪs smaɪl/"}, {"t": "buy a pie", "p": "/baɪ‿ʲə paɪ/"}, {"t": "fly high in the sky", "p": "/flaɪ haɪ‿ʲɪn ðə skaɪ/"}], "sentences": [{"t": "Try to find a quiet time to rest your mind.", "p": "/tʃɹaɪ tə faɪnd‿ə ˈkwaɪət taɪm tə ɹɛst jʊɹ maɪnd ↘/"}, {"t": "The child wore a nice tie and did not lie.", "p": "/ðə tʃaɪld wɔːɹ‿ə naɪs taɪ‿ʲən ˈdɪdʔn̩t laɪ ↘/"}]}, "/aʊ/": {"phrases": [{"t": "around town", "p": "/əˈɹaʊnd taʊn/"}, {"t": "loud sound", "p": "/laʊd saʊnd/"}, {"t": "white cloud", "p": "/waɪt klaʊd/"}, {"t": "out of the house", "p": "/aʊd‿əv ðə haʊs/"}], "sentences": [{"t": "How many flowers are growing outside your house now?", "p": "/haʊ ˈmɛni ˈflaʊɚz‿ɑːɹ ˈɡɹoʊɪŋ‿aʊtˈsaɪd jʊɹ haʊs naʊ ↘/"}, {"t": "Sit down and watch the dark cloud move south.", "p": "/sɪt̚ daʊn‿ən wɑːtʃ ðə dɑːɹk klaʊd muːv saʊθ ↘/"}]}, "/ɔɪ/": {"phrases": [{"t": "good choice", "p": "/ɡʊd tʃɔɪs/"}, {"t": "loud noise", "p": "/laʊd nɔɪz/"}, {"t": "joyful boy", "p": "/ˈdʒɔɪfəl bɔɪ/"}, {"t": "a shiny coin", "p": "/ə ˈʃaɪni kɔɪn/"}], "sentences": [{"t": "The joyful boy enjoyed playing with his new toy.", "p": "/ðə ˈdʒɔɪfəl bɔɪ‿ʲɪnˈdʒɔɪd ˈpleɪɪŋ wɪθ hɪz nuː tɔɪ ↘/"}, {"t": "Point to the oil bottle and speak in a clear voice.", "p": "/pɔɪnt tə ði‿ʲɔɪl ˈbɑːdəl‿ən spiːk‿ɪn‿ə klɪɹ vɔɪs ↘/"}]}, "/θ/": {"phrases": [{"t": "thank you", "p": "/ˈθæŋk ju/"}, {"t": "three months", "p": "/θɹiː mʌnθs/"}, {"t": "healthy mouth", "p": "/ˈhɛlθi maʊθ/"}, {"t": "thick earth", "p": "/θɪk ɝːθ/"}], "sentences": [{"t": "Nothing is better than a healthy life on earth.", "p": "/ˈnʌθɪŋ‿ɪz ˈbɛdɚ ðən‿ə ˈhɛlθi laɪf‿ɑːn‿ɝːθ ↘/"}, {"t": "That athlete ran three miles through the thick fog.", "p": "/ðæt ˈæθliːt ɹæn θɹiː maɪlz θɹuː ðə θɪk fɔːɡ ↘/"}]}, "/ð/": {"phrases": [{"t": "this and that", "p": "/ðɪs‿ən ðæt/"}, {"t": "mother and father", "p": "/ˈmʌðɚ‿ən ˈfɑːðɚ/"}, {"t": "smooth weather", "p": "/smuːð ˈwɛðɚ/"}, {"t": "breathe together", "p": "/bɹiːð təˈɡɛðɚ/"}], "sentences": [{"t": "Breathe slowly and bathe in the warm sun over there.", "p": "/bɹiːð ˈsloʊli‿ʲən beɪð‿ɪn ðə wɔːɹm sʌn‿ˈoʊvɚ ðɛɹ ↘/"}, {"t": "They told their brother that the road is smooth.", "p": "/ðeɪ toʊld ðɛɹ ˈbɹʌðɚ ðæt ðə ɹoʊd‿ɪz smuːð ↘/"}]}, "/ɹ/": {"phrases": [{"t": "red car", "p": "/ɹɛd kɑːɹ/"}, {"t": "right around", "p": "/ɹaɪd‿əˈɹaʊnd/"}, {"t": "write it wrong", "p": "/ɹaɪd‿ɪt ɹɔːŋ/"}, {"t": "carry tomorrow", "p": "/ˈkæɹi təˈmɑːɹoʊ/"}], "sentences": [{"t": "I am sorry I wrote the wrong address on the wrap.", "p": "/aɪm ˈsɑːɹi‿ʲaɪ ɹoʊt ðə ɹɔːŋ‿əˈdɹɛs‿ɑːn ðə ɹæp ↘/"}, {"t": "Are you ready to carry the red bag tomorrow?", "p": "/ɑːɹ ju ˈɹɛdi tə ˈkæɹi ðə ɹɛd bæɡ təˈmɑːɹoʊ ↗/"}]}, "/l/": {"phrases": [{"t": "small bell", "p": "/smɔːl bɛl/"}, {"t": "local people", "p": "/ˈloʊkəl ˈpiːpəl/"}, {"t": "feel well", "p": "/fiːl wɛl/"}, {"t": "little table", "p": "/ˈlɪdəl ˈteɪbəl/"}], "sentences": [{"t": "Look at the light on the little local table.", "p": "/lʊk‿æt ðə laɪd‿ɑːn ðə ˈlɪdəl ˈloʊkəl ˈteɪbəl ↘/"}, {"t": "Tell them I love to smile when the bell rings.", "p": "/tɛl‿əm‿aɪ lʌv tə smaɪl wɛn ðə bɛl ɹɪŋz ↘/"}]}, "/p/": {"phrases": [{"t": "paper cup", "p": "/ˈpeɪpɚ kʌp/"}, {"t": "happy people", "p": "/ˈhæpi ˈpiːpəl/"}, {"t": "stop and help", "p": "/stɑːp‿ən hɛlp/"}, {"t": "apple park", "p": "/ˈæpəl pɑːɹk/"}], "sentences": [{"t": "What happened to the pen and paper on the table?", "p": "/wʌt ˈhæpənd tə ðə pɛn‿ən ˈpeɪpɚ‿ɑːn ðə ˈteɪbəl ↘/"}, {"t": "Stop by the park to help the happy people.", "p": "/stɑːp baɪ ðə pɑːɹk tə hɛlp ðə ˈhæpi ˈpiːpəl ↘/"}]}, "/t/": {"phrases": [{"t": "take time", "p": "/teɪk taɪm/"}, {"t": "top table", "p": "/tɑːp ˈteɪbəl/"}, {"t": "better matter", "p": "/ˈbɛdɚ ˈmædɚ/"}, {"t": "worked and stopped", "p": "/wɝːkt‿ən stɑːpt/"}], "sentences": [{"t": "Tell me what time we take the train today.", "p": "/tɛl mi wʌt taɪm wi teɪk ðə tʃɹeɪn təˈdeɪ ↘/"}, {"t": "She washed the bottle and stopped to talk.", "p": "/ʃi wɑːʃt ðə ˈbɑːdəl‿ən stɑːpt tə tɔːk ↘/"}]}, "/k/": {"phrases": [{"t": "cold coffee", "p": "/koʊld ˈkɔːfi/"}, {"t": "black clock", "p": "/blæk klɑːk/"}, {"t": "quick question", "p": "/kwɪk ˈkwɛstʃən/"}, {"t": "back to school", "p": "/bæk tə skuːl/"}], "sentences": [{"t": "I have a quick question about my stomach and headache.", "p": "/aɪ hæv‿ə kwɪk ˈkwɛstʃən‿əˈbaʊt maɪ ˈstʌmək‿ən ˈhɛdeɪk ↘/"}, {"t": "Check the key in your book before going back to work.", "p": "/tʃɛk ðə kiː‿ʲɪn jʊɹ bʊk bɪˈfɔːɹ ˈɡoʊɪŋ bæk tə wɝːk ↘/"}]}, "/f/": {"phrases": [{"t": "safe life", "p": "/seɪf laɪf/"}, {"t": "coffee office", "p": "/ˈkɔːfi ˈɔːfɪs/"}, {"t": "phone photo", "p": "/foʊn ˈfoʊdoʊ/"}, {"t": "tough enough", "p": "/tʌf‿ɪˈnʌf/"}], "sentences": [{"t": "He took a phone photo of a funny elephant.", "p": "/hi tʊk‿ə foʊn ˈfoʊdoʊ‿ʷəv‿ə ˈfʌni ˈɛləfənt ↘/"}, {"t": "Laugh off the tough day and find a safe place.", "p": "/læf‿ɔːf ðə tʌf deɪ‿ʲən faɪnd‿ə seɪf pleɪs ↘/"}]}, "/v/": {"phrases": [{"t": "very vivid", "p": "/ˈvɛɹi ˈvɪvɪd/"}, {"t": "five movies", "p": "/faɪv ˈmuːviz/"}, {"t": "love to travel", "p": "/lʌv tə ˈtʃɹævəl/"}, {"t": "leave at five", "p": "/liːv‿æt faɪv/"}], "sentences": [{"t": "I love the sound of her voice when we travel.", "p": "/aɪ lʌv ðə saʊnd‿əv hɚ vɔɪs wɛn wi ˈtʃɹævəl ↘/"}, {"t": "Never leave your keys on top of the five boxes.", "p": "/ˈnɛvɚ liːv jʊɹ kiːz‿ɑːn tɑːp‿əv ðə faɪv ˈbɑːksɪz ↘/"}]}, "/s/": {"phrases": [{"t": "nice city", "p": "/naɪs ˈsɪdi/"}, {"t": "bus stop", "p": "/bʌs‿stɑːp/"}, {"t": "science class", "p": "/ˈsaɪəns klæs/"}, {"t": "a glass of ice", "p": "/ə ɡlæs‿əv‿aɪs/"}], "sentences": [{"t": "Do not miss the science scene in the city center.", "p": "/doʊnt mɪs ðə ˈsaɪəns siːn‿ɪn ðə ˈsɪdi ˈsɛnɚ ↘/"}, {"t": "She ate a piece of rice cake in the sunny house.", "p": "/ʃi‿ʲeɪd‿ə piːs‿əv ɹaɪs keɪk‿ɪn ðə ˈsʌni haʊs ↘/"}]}, "/z/": {"phrases": [{"t": "easy music", "p": "/ˈiːzi ˈmjuːzɪk/"}, {"t": "busy zoo", "p": "/ˈbɪzi zuː/"}, {"t": "jazz buzz", "p": "/dʒæz bʌz/"}, {"t": "close your eyes", "p": "/kloʊz jʊɹ‿aɪz/"}], "sentences": [{"t": "The dogs love to play near the rose garden.", "p": "/ðə dɔːɡz lʌv tə pleɪ nɪɹ ðə ɹoʊz ˈɡɑːɹdən ↘/"}, {"t": "Please listen to zero noise because I am busy.", "p": "/pliːz ˈlɪsən tə ˈzɪɹoʊ nɔɪz bɪˈkɔːz‿aɪm ˈbɪzi ↘/"}]}, "/ʃ/": {"phrases": [{"t": "special shop", "p": "/ˈspɛʃəl ʃɑːp/"}, {"t": "social session", "p": "/ˈsoʊʃəl ˈsɛʃən/"}, {"t": "fresh fish", "p": "/fɹɛʃ fɪʃ/"}, {"t": "sure about sugar", "p": "/ʃʊɹ‿əˈbaʊt ˈʃʊɡɚ/"}], "sentences": [{"t": "The chef used a machine to open the champagne.", "p": "/ðə ʃɛf juːzd‿ə məˈʃiːn tuː‿ʷˈoʊpən ðə ʃæmˈpeɪn ↘/"}, {"t": "Essential information was shared in our discussion session.", "p": "/ɪˈsɛnʃəl ˌɪnfɚˈmeɪʃən wəz ʃɛɹd‿ɪn‿aʊɚ dɪˈskʌʃən ˈsɛʃən ↘/"}]}, "/tʃ/": {"phrases": [{"t": "check the watch", "p": "/tʃɛk ðə wɑːtʃ/"}, {"t": "kitchen chair", "p": "/ˈkɪtʃən tʃɛɹ/"}, {"t": "future nature", "p": "/ˈfjuːtʃɚ ˈneɪtʃɚ/"}, {"t": "catch the question", "p": "/kætʃ ðə ˈkwɛstʃən/"}], "sentences": [{"t": "Do you have a suggestion or question about the picture?", "p": "/də ju hæv‿ə səɡˈdʒɛstʃən‿ɔːɹ ˈkwɛstʃən‿əˈbaʊt ðə ˈpɪktʃɚ ↗/"}, {"t": "Catch the bus to meet the teacher for lunch.", "p": "/kætʃ ðə bʌs tə miːt ðə ˈtiːtʃɚ fɚ lʌntʃ ↘/"}]}, "/dʒ/": {"phrases": [{"t": "great job", "p": "/ɡɹeɪt dʒɑːb/"}, {"t": "giant gym", "p": "/ˈdʒaɪənt dʒɪm/"}, {"t": "orange juice", "p": "/ˈɔːɹɪndʒ dʒuːs/"}, {"t": "college education", "p": "/ˈkɑːlɪdʒ ˌɛdʒəˈkeɪʃən/"}], "sentences": [{"t": "In general, going to the gym gives you great energy.", "p": "/ɪn ˈdʒɛnɚəl ↗, ˈɡoʊɪŋ tə ðə dʒɪm ɡɪvz ju ɡɹeɪt ˈɛnɚdʒi ↘/"}, {"t": "The graduate crossed the bridge to change a page.", "p": "/ðə ˈɡɹædʒuət kɹɔːst ðə bɹɪdʒ tə tʃeɪndʒ‿ə peɪdʒ ↘/"}]}, "/w/": {"phrases": [{"t": "warm water", "p": "/wɔːɹm ˈwɔːdɚ/"}, {"t": "white window", "p": "/waɪt ˈwɪndoʊ/"}, {"t": "quick work", "p": "/kwɪk wɝːk/"}, {"t": "once a week", "p": "/wʌns‿ə wiːk/"}], "sentences": [{"t": "What and where will we work when the weather is warm?", "p": "/wʌt‿ən wɛɹ wɪl wi wɝːk wɛn ðə ˈwɛðɚ‿ɪz wɔːɹm ↘/"}, {"t": "She asked one quick question quite clearly once.", "p": "/ʃi‿ʲæskt wʌn kwɪk ˈkwɛstʃən kwaɪt ˈklɪɹli wʌns ↘/"}]}, "/ŋ/": {"phrases": [{"t": "long song", "p": "/lɔːŋ sɔːŋ/"}, {"t": "morning speaking", "p": "/ˈmɔːɹnɪŋ ˈspiːkɪŋ/"}, {"t": "thank my uncle", "p": "/θæŋk maɪ‿ʲˈʌŋkəl/"}, {"t": "working and listening", "p": "/ˈwɝːkɪŋ‿ən ˈlɪsənɪŋ/"}], "sentences": [{"t": "My uncle is going to the bank to drink coffee this morning.", "p": "/maɪ‿ʲˈʌŋkəl‿ɪz ˈɡoʊɪŋ tə ðə bæŋk tə dʒɹɪŋk ˈkɔːfi ðɪs ˈmɔːɹnɪŋ ↘/"}, {"t": "Thank you for listening and speaking clearly while working.", "p": "/θæŋk ju fɚ ˈlɪsənɪŋ‿ən ˈspiːkɪŋ ˈklɪɹli waɪl ˈwɝːkɪŋ ↘/"}]}};

const CHAPTERS = [
  {
    id: 'ch1', num: 1, icon: 'graphic_eq',
    title: 'Nguyên âm (17)',
    fullTitle: 'Chương 1: Hệ thống 17 Nguyên âm Mỹ (The Vowel Sounds)',
    desc: 'Cơ chế tạo nguyên âm (Production of Vowels): Nguyên âm được tạo ra khi luồng hơi thoát tự do không bị cản trở; hình dáng môi, độ mở hàm và vị trí lưỡi quyết định sắc thái âm. Luyện phát âm từng âm qua Micro để theo dõi tỷ lệ đúng/tổng.',
    type: 'ipa',
    items: [
      {
        sym: '/iː/', word: 'sheep', ipaWord: '/ʃiːp/', group: '12 Nguyên âm đơn (Monophthongs)', tag: 'Căng (Tense)',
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
        sym: '/ɪ/', word: 'ship', ipaWord: '/ʃɪp/', group: '12 Nguyên âm đơn (Monophthongs)', tag: 'Chùng (Lax)',
        anatomy: {
          lips: 'Thả lỏng hoàn toàn môi và khóe miệng (tuyệt đối không cười hay kéo ngang).',
          tongue: 'Thân lưỡi hạ thấp hơn /iː/ một nấc, nằm mềm ở vị trí cao-trung bình phía trước.',
          jaw: 'Hạ nhẹ hàm dưới một chút so với /iː/.',
          air: 'Hữu thanh, âm ngắn gọn và trầm hơn chữ "i" tiếng Việt.'
        },
        vnTip: 'Mẹo dễ nhớ: Giữ khẩu hình như chuẩn bị nói "ê" thả lỏng nhưng lại phát ra âm "i" thật nhanh.',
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
        sym: '/ɛ/', word: 'bed', ipaWord: '/bɛd/', group: '12 Nguyên âm đơn (Monophthongs)', tag: 'Chùng (Lax)',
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
        sym: '/æ/', word: 'cat', ipaWord: '/kæt/', group: '12 Nguyên âm đơn (Monophthongs)', tag: 'Mở căng (Ash)',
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
        sym: '/ɑː/', word: 'hot', ipaWord: '/hɑːt/', group: '12 Nguyên âm đơn (Monophthongs)', tag: 'Mở sau',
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
        sym: '/ɔː/', word: 'law', ipaWord: '/lɔː/', group: '12 Nguyên âm đơn (Monophthongs)', tag: 'Tròn mở sau',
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
        sym: '/ʌ/', word: 'cup', ipaWord: '/kʌp/', group: '12 Nguyên âm đơn (Monophthongs)', tag: 'Trung tâm ngắn',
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
        sym: '/ə/', word: 'about', ipaWord: '/əˈbaʊt/', group: '12 Nguyên âm đơn (Monophthongs)', tag: 'Schwa (Yếu)',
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
        sym: '/ɝː/', word: 'bird', ipaWord: '/bɝːd/', group: '12 Nguyên âm đơn (Monophthongs)', tag: 'Cong lưỡi nhấn',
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
        sym: '/ɚ/', word: 'teacher', ipaWord: '/ˈtiːtʃɚ/', group: '12 Nguyên âm đơn (Monophthongs)', tag: 'Cong lưỡi yếu',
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
        sym: '/ʊ/', word: 'book', ipaWord: '/bʊk/', group: '12 Nguyên âm đơn (Monophthongs)', tag: 'Chùng (Lax)',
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
        sym: '/uː/', word: 'food', ipaWord: '/fuːd/', group: '12 Nguyên âm đơn (Monophthongs)', tag: 'Căng (Tense)',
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
      },
      {
        sym: '/eɪ/', word: 'day', ipaWord: '/deɪ/', group: '5 Nguyên âm đôi (Diphthongs)', tag: 'Trượt về /ɪ/',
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
        sym: '/oʊ/', word: 'go', ipaWord: '/ɡoʊ/', group: '5 Nguyên âm đôi (Diphthongs)', tag: 'Trượt về /ʊ/',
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
        sym: '/aɪ/', word: 'time', ipaWord: '/taɪm/', group: '5 Nguyên âm đôi (Diphthongs)', tag: 'Trượt về /ɪ/',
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
        sym: '/aʊ/', word: 'now', ipaWord: '/naʊ/', group: '5 Nguyên âm đôi (Diphthongs)', tag: 'Trượt về /ʊ/',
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
        sym: '/ɔɪ/', word: 'boy', ipaWord: '/bɔɪ/', group: '5 Nguyên âm đôi (Diphthongs)', tag: 'Trượt về /ɪ/',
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
    id: 'ch2', num: 2, icon: 'auto_stories',
    title: 'Chi tiết nguyên âm',
    fullTitle: 'Chương 2: Nguyên âm chuyên sâu (Vowels in Detail)',
    desc: 'Mỗi từ, cặp so sánh và câu ví dụ đều được tách thành thẻ riêng có nút nghe và ghi âm độc lập.',
    type: 'rules',
    rules: [
      {
        tag: 'CHỮ O KHÓ',
        title: '1. Tất cả các cách phát âm của chữ "o" trong tiếng Anh Mỹ',
        desc: 'Chữ "o" có 6 nhóm cách đọc phổ biến tùy từ. Bấm loa nghe từng từ và bấm Micro để luyện kiểm tra riêng từng từ:',
        groups: [
          {
            subTitle: '/ɑː/ — Phổ biến nhất (mở hàm sâu, không tròn môi)',
            kind: 'single',
            items: [
              { w: 'hot', ipa: '/hɑːt/' }, { w: 'stop', ipa: '/stɑːp/' }, { w: 'job', ipa: '/dʒɑːb/' },
              { w: 'doctor', ipa: '/ˈdɑːktɚ/' }, { w: 'box', ipa: '/bɑːks/' }, { w: 'clock', ipa: '/klɑːk/' },
              { w: 'bottle', ipa: '/ˈbɑːdəl/' }, { w: 'problem', ipa: '/ˈpɹɑːbləm/' }
            ]
          },
          {
            subTitle: '/ʌ/ — Trung tâm ngắn (hay gặp trước m, n, v, th)',
            kind: 'single',
            items: [
              { w: 'love', ipa: '/lʌv/' }, { w: 'come', ipa: '/kʌm/' }, { w: 'some', ipa: '/sʌm/' },
              { w: 'done', ipa: '/dʌn/' }, { w: 'mother', ipa: '/ˈmʌðɚ/' }, { w: 'brother', ipa: '/ˈbɹʌðɚ/' },
              { w: 'money', ipa: '/ˈmʌni/' }, { w: 'company', ipa: '/ˈkʌmpəni/' }, { w: 'month', ipa: '/mʌnθ/' }, { w: 'front', ipa: '/fɹʌnt/' }
            ]
          },
          {
            subTitle: '/oʊ/ — Trượt tròn môi ở cuối',
            kind: 'single',
            items: [
              { w: 'go', ipa: '/ɡoʊ/' }, { w: 'home', ipa: '/hoʊm/' }, { w: 'phone', ipa: '/foʊn/' },
              { w: 'open', ipa: '/ˈoʊpən/' }, { w: 'cold', ipa: '/koʊld/' }, { w: 'old', ipa: '/oʊld/' },
              { w: 'most', ipa: '/moʊst/' }, { w: 'only', ipa: '/ˈoʊnli/' }, { w: 'both', ipa: '/boʊθ/' }
            ]
          },
          {
            subTitle: '/ɔː/ — Tròn mở sau (thường trước g, f, s, ng)',
            kind: 'single',
            items: [
              { w: 'dog', ipa: '/dɔːɡ/' }, { w: 'coffee', ipa: '/ˈkɔːfi/' }, { w: 'long', ipa: '/lɔːŋ/' },
              { w: 'song', ipa: '/sɔːŋ/' }, { w: 'strong', ipa: '/stɹɔːŋ/' }, { w: 'office', ipa: '/ˈɔːfɪs/' },
              { w: 'cost', ipa: '/kɔːst/' }, { w: 'lost', ipa: '/lɔːst/' }
            ]
          },
          {
            subTitle: 'Ngoại lệ hay gặp (/uː/, /ʊ/, /ə/, /ɪ/)',
            kind: 'single',
            items: [
              { w: 'do', ipa: '/duː/' }, { w: 'move', ipa: '/muːv/' }, { w: 'lose', ipa: '/luːz/' },
              { w: 'woman', ipa: '/ˈwʊmən/', note: 'số ít (/ʊ/)' }, { w: 'women', ipa: '/ˈwɪmɪn/', note: 'số nhiều (/ɪ/)' },
              { w: 'wolf', ipa: '/wʊlf/' }, { w: 'today', ipa: '/təˈdeɪ/' }, { w: 'police', ipa: '/pəˈliːs/' }
            ]
          },
          {
            subTitle: 'Câu tổng hợp 4 âm của chữ "o"',
            kind: 'sentence',
            items: [
              { text: 'My brother got a cold coffee at the office.', ipa: '/maɪ ˈbɹʌðɚ ɡɑːd‿ə koʊld ˈkɔːfi‿ʲæt ði‿ʲˈɔːfɪs ↘/', note: 'Kết hợp /ʌ/ (brother), /ɑː/ (got), /oʊ/ (cold), /ɔː/ (coffee, office)' }
            ]
          }
        ]
      },
      {
        tag: '/uː/ vs /juː/',
        title: '2. Phân biệt đầy đủ /uː/ và /juː/ (có âm trượt /j/)',
        desc: 'Sau p, b, f, v, m, c, k, h giữ âm /juː/. Sau t, d, n, l, s giọng Mỹ đọc thẳng /uː/ (không chèn /j/).',
        groups: [
          {
            subTitle: 'Cặp so sánh /uː/ vs. /juː/ (Nghe lần lượt 2 từ)',
            kind: 'pair',
            items: [
              { w1: 'food', ipa1: '/fuːd/', w2: 'feud', ipa2: '/fjuːd/' },
              { w1: 'boot', ipa1: '/buːt/', w2: 'beauty', ipa2: '/ˈbjuːdi/' },
              { w1: 'coo', ipa1: '/kuː/', w2: 'cue', ipa2: '/kjuː/' },
              { w1: 'who', ipa1: '/huː/', w2: 'hue', ipa2: '/hjuː/' },
              { w1: 'moo', ipa1: '/muː/', w2: 'mew', ipa2: '/mjuː/' }
            ]
          },
          {
            subTitle: 'Từ bắt buộc giữ /juː/',
            kind: 'single',
            items: [
              { w: 'music', ipa: '/ˈmjuːzɪk/' }, { w: 'cute', ipa: '/kjuːt/' }, { w: 'pure', ipa: '/pjʊɹ/' },
              { w: 'few', ipa: '/fjuː/' }, { w: 'view', ipa: '/vjuː/' }, { w: 'huge', ipa: '/hjuːdʒ/' },
              { w: 'use', ipa: '/juːz/' }, { w: 'computer', ipa: '/kəmˈpjuːdɚ/' }
            ]
          },
          {
            subTitle: 'Giọng Mỹ đọc gọn /uː/ (sau t, d, n, l, s)',
            kind: 'single',
            items: [
              { w: 'new', ipa: '/nuː/' }, { w: 'Tuesday', ipa: '/ˈtuːzdeɪ/' }, { w: 'tune', ipa: '/tuːn/' },
              { w: 'duty', ipa: '/ˈduːdi/' }, { w: 'student', ipa: '/ˈstuːdənt/' }, { w: 'suit', ipa: '/suːt/' },
              { w: 'super', ipa: '/ˈsuːpɚ/' }
            ]
          },
          {
            subTitle: 'Câu luyện tập',
            kind: 'sentence',
            items: [
              { text: 'The new student played cute music on Tuesday.', ipa: '/ðə nuː ˈstuːdənt pleɪd kjuːt ˈmjuːzɪk‿ɑːn ˈtuːzdeɪ ↘/', note: 'Đan xen /uː/ (new, student, Tuesday) và /juː/ (cute, music)' }
            ]
          }
        ]
      },
      {
        tag: 'VOWELS + /r/',
        title: '3. Trọn bộ 8 tổ hợp Nguyên âm đi kèm âm /r/ (Vowels + /r/)',
        desc: 'Giữ luồng hơi liền mạch từ nguyên âm sang cuộn lưỡi /ɹ/ chuẩn giọng Mỹ:',
        groups: [
          {
            subTitle: '/ɪɹ/ (trượt từ /ɪ/ sang /ɹ/)',
            kind: 'single',
            items: [
              { w: 'beer', ipa: '/bɪɹ/' }, { w: 'here', ipa: '/hɪɹ/' }, { w: 'near', ipa: '/nɪɹ/' },
              { w: 'clear', ipa: '/klɪɹ/' }, { w: 'year', ipa: '/jɪɹ/' }, { w: 'career', ipa: '/kəˈɹɪɹ/' }
            ]
          },
          {
            subTitle: '/ɛɹ/ (mở hàm ở /ɛ/ sang /ɹ/)',
            kind: 'single',
            items: [
              { w: 'bear', ipa: '/bɛɹ/' }, { w: 'care', ipa: '/kɛɹ/' }, { w: 'where', ipa: '/wɛɹ/' },
              { w: 'chair', ipa: '/tʃɛɹ/' }, { w: 'hair', ipa: '/hɛɹ/' }, { w: 'parent', ipa: '/ˈpɛɹənt/' }
            ]
          },
          {
            subTitle: '/ɑːɹ/ (hạ hàm sâu /ɑː/ sang /ɹ/)',
            kind: 'single',
            items: [
              { w: 'car', ipa: '/kɑːɹ/' }, { w: 'park', ipa: '/pɑːɹk/' }, { w: 'start', ipa: '/stɑːɹt/' },
              { w: 'hard', ipa: '/hɑːɹd/' }, { w: 'heart', ipa: '/hɑːɹt/' }, { w: 'party', ipa: '/ˈpɑːɹdi/' }
            ]
          },
          {
            subTitle: '/ɔːɹ/ (môi tròn /ɔː/ sang /ɹ/)',
            kind: 'single',
            items: [
              { w: 'more', ipa: '/mɔːɹ/' }, { w: 'door', ipa: '/dɔːɹ/' }, { w: 'four', ipa: '/fɔːɹ/' },
              { w: 'store', ipa: '/stɔːɹ/' }, { w: 'morning', ipa: '/ˈmɔːɹnɪŋ/' }, { w: 'warm', ipa: '/wɔːɹm/' }
            ]
          },
          {
            subTitle: '/ʊɹ/ (môi khum nhẹ /ʊ/ sang /ɹ/)',
            kind: 'single',
            items: [
              { w: 'tour', ipa: '/tʊɹ/' }, { w: 'sure', ipa: '/ʃʊɹ/' }, { w: 'pure', ipa: '/pjʊɹ/' },
              { w: 'cure', ipa: '/kjʊɹ/' }, { w: 'poor', ipa: '/pʊɹ/' }, { w: 'tourist', ipa: '/ˈtʊɹɪst/' }
            ]
          },
          {
            subTitle: '/aɪɚ/ & /aʊɚ/ (nguyên âm đôi + /ɚ/)',
            kind: 'single',
            items: [
              { w: 'fire', ipa: '/faɪɚ/' }, { w: 'tired', ipa: '/taɪɚd/' }, { w: 'quiet', ipa: '/ˈkwaɪət/' },
              { w: 'hour', ipa: '/aʊɚ/' }, { w: 'flower', ipa: '/ˈflaʊɚ/' }, { w: 'power', ipa: '/ˈpaʊɚ/' }
            ]
          }
        ]
      },
      {
        tag: 'TỔNG ÔN NHÓM ÂM',
        title: '4. Đối chiếu các cặp & chuỗi nguyên âm dễ lẫn',
        desc: 'Luyện từng cặp tối thiểu để kiểm soát chính xác độ mở hàm và độ chu tròn của môi:',
        groups: [
          {
            subTitle: 'Cặp so sánh đối lập (/ɛ, æ, ʌ, ɑː, ɔː, oʊ/)',
            kind: 'pair',
            items: [
              { w1: 'cat', ipa1: '/kæt/', w2: 'cut', ipa2: '/kʌt/' },
              { w1: 'cut', ipa1: '/kʌt/', w2: 'cot', ipa2: '/kɑːt/' },
              { w1: 'caught', ipa1: '/kɔːt/', w2: 'coat', ipa2: '/koʊt/' },
              { w1: 'bet', ipa1: '/bɛt/', w2: 'bat', ipa2: '/bæt/' },
              { w1: 'hat', ipa1: '/hæt/', w2: 'hot', ipa2: '/hɑːt/' },
              { w1: 'hall', ipa1: '/hɔːl/', w2: 'hole', ipa2: '/hoʊl/' }
            ]
          },
          {
            subTitle: 'Câu luyện tổng hợp',
            kind: 'sentence',
            items: [
              { text: 'I cut the cat\'s coat on the hot cot.', ipa: '/aɪ kʌt ðə kæts koʊt‿ɑːn ðə hɑːt kɑːt ↘/', note: 'Kiểm soát đồng thời 4 âm /ʌ, æ, oʊ, ɑː/' }
            ]
          }
        ]
      }
    ]
  },
  {
    id: 'ch3', num: 3, icon: 'record_voice_over',
    title: 'Phụ âm Mỹ (16)',
    fullTitle: 'Chương 3: Cơ chế Phụ âm & 16 Phụ âm cốt lõi (Consonants)',
    desc: 'Luyện đối chiếu từng cặp độ dài nguyên âm trước phụ âm hữu thanh/vô thanh, phân biệt âm tắc vs. âm kéo dài và thực hành 16 phụ âm quan trọng nhất.',
    type: 'hybrid',
    rules: [
      {
        tag: 'VOWEL LENGTH',
        title: '1. Độ dài nguyên âm trước phụ âm Hữu thanh (dài) vs. Vô thanh (ngắn)',
        desc: 'Nguyên âm đứng trước phụ âm HỮU THANH (/b, d, ɡ, v, z, dʒ/) luôn ngân DÀI rõ rệt hơn trước phụ âm VÔ THANH (/p, t, k, f, s, tʃ/). Bấm loa để nghe rõ sự khác biệt độ dài của từng cặp:',
        groups: [
          {
            subTitle: 'Cặp /d/ (dài) vs. /t/ (ngắn)',
            kind: 'pair',
            items: [
              { w1: 'bead', ipa1: '/biːd/', w2: 'beat', ipa2: '/bit/' },
              { w1: 'ride', ipa1: '/ɹaːɪd/', w2: 'write', ipa2: '/ɹaɪt/' },
              { w1: 'sad', ipa1: '/sæːd/', w2: 'sat', ipa2: '/sæt/' },
              { w1: 'code', ipa1: '/koːʊd/', w2: 'coat', ipa2: '/koʊt/' }
            ]
          },
          {
            subTitle: 'Cặp /ɡ/ (dài) vs. /k/ (ngắn) & /b/ (dài) vs. /p/ (ngắn)',
            kind: 'pair',
            items: [
              { w1: 'bag', ipa1: '/bæːɡ/', w2: 'back', ipa2: '/bæk/' },
              { w1: 'pig', ipa1: '/pɪːɡ/', w2: 'pick', ipa2: '/pɪk/' },
              { w1: 'cab', ipa1: '/kæːb/', w2: 'cap', ipa2: '/kæp/' },
              { w1: 'robe', ipa1: '/ɹoːʊb/', w2: 'rope', ipa2: '/ɹoʊp/' }
            ]
          },
          {
            subTitle: 'Cặp /z/ vs. /s/, /v/ vs. /f/ & /dʒ/ vs. /tʃ/',
            kind: 'pair',
            items: [
              { w1: 'eyes', ipa1: '/aːɪz/', w2: 'ice', ipa2: '/aɪs/' },
              { w1: 'prize', ipa1: '/pɹaːɪz/', w2: 'price', ipa2: '/pɹaɪs/' },
              { w1: 'leave', ipa1: '/liːv/', w2: 'leaf', ipa2: '/liːf/' },
              { w1: 'save', ipa1: '/seːɪv/', w2: 'safe', ipa2: '/seɪf/' },
              { w1: 'badge', ipa1: '/bæːdʒ/', w2: 'batch', ipa2: '/bætʃ/' },
              { w1: 'ridge', ipa1: '/ɹɪːdʒ/', w2: 'rich', ipa2: '/ɹɪtʃ/' }
            ]
          }
        ]
      },
      {
        tag: 'STOPS vs CONTINUANTS',
        title: '2. Phân loại Âm tắc (Stops) và Âm kéo dài (Continuants)',
        desc: 'Âm tắc (/p, b, t, d, k, ɡ/) chặn hơi hoàn toàn rồi bật; Âm kéo dài (/f, v, θ, ð, s, z, ʃ, ʒ, m, n, ŋ, l, ɹ/) thổi hơi liên tục không bị ngắt:',
        groups: [
          {
            subTitle: '6 Âm tắc (Stops: /p, b, t, d, k, ɡ/)',
            kind: 'single',
            items: [
              { w: 'stop', ipa: '/stɑːp/', note: 'chặn 2 môi' }, { w: 'cab', ipa: '/kæb/', note: 'hữu thanh' },
              { w: 'cat', ipa: '/kæt/', note: 'chặn đầu lưỡi' }, { w: 'bad', ipa: '/bæd/', note: 'hữu thanh' },
              { w: 'back', ipa: '/bæk/', note: 'chặn cuống lưỡi' }, { w: 'big', ipa: '/bɪɡ/', note: 'hữu thanh' }
            ]
          },
          {
            subTitle: 'Âm kéo dài (Continuants: xát, mũi, lỏng)',
            kind: 'single',
            items: [
              { w: 'five', ipa: '/faɪv/' }, { w: 'think', ipa: '/θɪŋk/' }, { w: 'zoo', ipa: '/zuː/' },
              { w: 'fresh', ipa: '/fɹɛʃ/' }, { w: 'sing', ipa: '/sɪŋ/' }, { w: 'feel', ipa: '/fiːl/' }
            ]
          }
        ]
      }
    ],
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
        pairTitle: 'Đối chiếu /v/ vs. /b/, /w/ & /f/',
        pairs: [{ w1: 'vest /vɛst/', w2: 'best /bɛst/' }, { w1: 'vote /voʊt/', w2: 'boat /boʊt/' }, { w1: 'vine /vaɪn/', w2: 'wine /waɪn/' }, { w1: 'leave /liːv/', w2: 'leaf /liːf/' }],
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
      },
      {
        sym: '/w/', word: 'water', ipaWord: '/ˈwɔːdɚ/', tag: 'Tròn môi hữu thanh',
        anatomy: {
          lips: 'Chu tròn căng và đẩy môi về phía trước như đang huýt sáo (giống âm /uː/), tuyệt đối KHÔNG để răng trên chạm môi dưới.',
          tongue: 'Phần cuống lưỡi nâng cao nhẹ về phía vòm mềm, đầu lưỡi thả lỏng.',
          jaw: 'Hàm mở rất hẹp rồi mở nhanh sang nguyên âm kế tiếp.',
          air: 'HỮU THANH — dây thanh quản rung nhẹ khi môi mở bật ra.'
        },
        vnTip: 'Lỗi phổ biến nhất là nhầm /w/ với /v/ (wine vs. vine, west vs. vest). Với /w/, môi phải chu tròn; với /v/, răng trên chạm môi dưới.',
        words: [
          { w: 'water', p: '/ˈwɔːdɚ/' }, { w: 'work', p: '/wɝːk/' }, { w: 'window', p: '/ˈwɪndoʊ/' }, { w: 'weather', p: '/ˈwɛðɚ/' },
          { w: 'west', p: '/wɛst/' }, { w: 'wine', p: '/waɪn/' }, { w: 'quick', p: '/kwɪk/' }, { w: 'one', p: '/wʌn/' }
        ],
        pairTitle: 'Đối chiếu /w/ vs. /v/',
        pairs: [
          { w1: 'west /wɛst/', w2: 'vest /vɛst/' }, { w1: 'wine /waɪn/', w2: 'vine /vaɪn/' },
          { w1: 'worse /wɝːs/', w2: 'verse /vɝːs/' }, { w1: 'wet /wɛt/', w2: 'vet /vɛt/' }
        ],
        sentences: [
          { t: 'We walked west in the warm weather.', p: '/wi wɔːkt wɛst‿ɪn ðə wɔːɹm ˈwɛðɚ ↘/' },
          { t: 'Wendy wants one window open.', p: '/ˈwɛndi wɑːnts wʌn ˈwɪndoʊ‿ʷˈoʊpən ↘/' }
        ]
      },
      {
        sym: '/ŋ/', word: 'sing', ipaWord: '/sɪŋ/', tag: 'Âm mũi vòm mềm',
        anatomy: {
          lips: 'Môi mở nhẹ tự nhiên.',
          tongue: 'Phần cuống lưỡi nâng lên áp sát vòm mềm phía sau (vị trí giống âm /k, ɡ/), đầu lưỡi hạ thấp chạm chân răng dưới.',
          jaw: 'Hàm mở nhỏ cố định.',
          air: 'HỮU THANH — luồng hơi thoát hoàn toàn qua ĐƯỜNG MŨI; KHÔNG bật âm /ɡ/ ở cuối từ (sing ≠ sing-gờ).'
        },
        vnTip: 'Phân biệt rõ: cuối từ hoặc gốc động từ + -er (sing, singer) chỉ đọc /ŋ/ không có /ɡ/; bên trong từ gốc (finger, angry, English) đọc /ŋɡ/.',
        words: [
          { w: 'sing', p: '/sɪŋ/' }, { w: 'long', p: '/lɔːŋ/' }, { w: 'morning', p: '/ˈmɔːɹnɪŋ/' }, { w: 'think', p: '/θɪŋk/' },
          { w: 'thing', p: '/θɪŋ/' }, { w: 'singer', p: '/ˈsɪŋɚ/' }, { w: 'finger', p: '/ˈfɪŋɡɚ/' }, { w: 'English', p: '/ˈɪŋɡlɪʃ/' }
        ],
        pairTitle: 'Đối chiếu /ŋ/ vs. /n/ & /ŋɡ/',
        pairs: [
          { w1: 'sing /sɪŋ/', w2: 'sin /sɪn/' }, { w1: 'thing /θɪŋ/', w2: 'thin /θɪn/' },
          { w1: 'singer /ˈsɪŋɚ/', w2: 'finger /ˈfɪŋɡɚ/' }, { w1: 'wing /wɪŋ/', w2: 'win /wɪn/' }
        ],
        sentences: [
          { t: 'The singer is singing a long song this morning.', p: '/ðə ˈsɪŋɚ‿ɪz ˈsɪŋɪŋ‿ə lɔːŋ sɔːŋ ðɪs ˈmɔːɹnɪŋ ↘/' },
          { t: 'I think learning English is interesting.', p: '/aɪ θɪŋk ˈlɝːnɪŋ‿ˈɪŋɡlɪʃ‿ɪz ˈɪntɹəstɪŋ ↘/' }
        ]
      }
    ]
  },
  {
    id: 'ch4', num: 4, icon: 'bolt',
    title: 'Biến âm & Đuôi từ',
    fullTitle: 'Chương 4: Phụ âm biến thể, Cụm phụ âm & Đuôi -ED / -S (Problematic Consonants)',
    desc: 'Mỗi từ, cặp so sánh và câu luyện tập đều tách thành thẻ riêng có nút nghe và ghi âm độc lập.',
    type: 'rules',
    rules: [
      {
        tag: '5 BIẾN THỂ ÂM T',
        title: '1. Đầy đủ 5 cách phát âm chữ "t" trong tiếng Anh Mỹ',
        desc: 'Bấm từng thẻ để nghe và luyện đúng vị trí biến âm của chữ "t":',
        groups: [
          {
            subTitle: '1) True T — Bật gió mạnh (đầu từ / âm tiết nhấn)',
            kind: 'single',
            items: [
              { w: 'time', ipa: '/taɪm/' }, { w: 'table', ipa: '/ˈteɪbəl/' }, { w: 'today', ipa: '/təˈdeɪ/' },
              { w: 'hotel', ipa: '/hoʊˈtɛl/' }, { w: 'return', ipa: '/ɹɪˈtɝːn/' }, { w: 'until', ipa: '/ənˈtɪl/' }
            ]
          },
          {
            subTitle: '2) Flap T ("Fast d") — Kẹp giữa 2 nguyên âm (hoặc sau /r/), âm sau không nhấn',
            kind: 'single',
            items: [
              { w: 'water', ipa: '/ˈwɔːdɚ/' }, { w: 'better', ipa: '/ˈbɛdɚ/' }, { w: 'city', ipa: '/ˈsɪdi/' },
              { w: 'little', ipa: '/ˈlɪdəl/' }, { w: 'bottle', ipa: '/ˈbɑːdəl/' }, { w: 'computer', ipa: '/kəmˈpjuːdɚ/' },
              { w: 'party', ipa: '/ˈpɑːɹdi/' }, { w: 'thirty', ipa: '/ˈθɝːdi/' }
            ]
          },
          {
            subTitle: '3) Silent T sau N — Lược bỏ /t/ khi đứng sau /n/ không trọng âm',
            kind: 'single',
            items: [
              { w: 'internet', ipa: '/ˈɪnɚnɛt/' }, { w: 'twenty', ipa: '/ˈtwɛni/' }, { w: 'center', ipa: '/ˈsɛnɚ/' },
              { w: 'interview', ipa: '/ˈɪnɚvjuː/' }, { w: 'printer', ipa: '/ˈpɹɪnɚ/' }, { w: 'winter', ipa: '/ˈwɪnɚ/' },
              { w: 'plenty', ipa: '/ˈplɛni/' }, { w: 'international', ipa: '/ˌɪnɚˈnæʃənəl/' }
            ]
          },
          {
            subTitle: '4) Glottal Stop — Chặn hơi ở cổ họng trước /ən/ (-tain, -ton, -tten)',
            kind: 'single',
            items: [
              { w: 'mountain', ipa: '/ˈmaʊnʔn̩/' }, { w: 'button', ipa: '/ˈbʌʔn̩/' }, { w: 'written', ipa: '/ˈɹɪʔn̩/' },
              { w: 'certain', ipa: '/ˈsɝːʔn̩/' }, { w: 'kitten', ipa: '/ˈkɪʔn̩/' }, { w: 'important', ipa: '/ɪmˈpɔːɹʔn̩t/' }
            ]
          },
          {
            subTitle: '5) Stop T (Held T) — Chặn lưỡi ngắt âm, KHÔNG bật gió',
            kind: 'single',
            items: [
              { w: 'hot', ipa: '/hɑːt̚/' }, { w: 'sit down', ipa: '/sɪt̚ daʊn/' }, { w: 'right now', ipa: '/ɹaɪt̚ naʊ/' },
              { w: 'football', ipa: '/ˈfʊt̚bɔːl/' }, { w: 'outside', ipa: '/ˌaʊt̚ˈsaɪd/' }, { w: 'great job', ipa: '/ɡɹeɪt̚ dʒɑːb/' }
            ]
          },
          {
            subTitle: 'Câu luyện Flap T khi nối 2 từ',
            kind: 'sentence',
            items: [
              { text: 'What a good idea!', ipa: '/ˈwʌdə ɡʊd‿aɪˈdiːə ↘/', note: 'What+a nối thành "wa-da"' },
              { text: 'Get a bottle of water.', ipa: '/ˈɡɛdə ˈbɑːdəl‿əv ˈwɔːdɚ ↘/', note: '3 vị trí Flap T liên tiếp' }
            ]
          }
        ]
      },
      {
        tag: 'CỤM TR & DR',
        title: '2. Phát âm cụm "tr" (/tʃɹ/) và "dr" (/dʒɹ/)',
        desc: 'Chu tròn môi sớm trước /ɹ/ để bật cụm tr (/tʃɹ/) và dr (/dʒɹ/) tự nhiên:',
        groups: [
          {
            subTitle: 'Cặp so sánh tr (/tʃɹ/) vs. dr (/dʒɹ/)',
            kind: 'pair',
            items: [
              { w1: 'train', ipa1: '/tʃɹeɪn/', w2: 'drain', ipa2: '/dʒɹeɪn/' },
              { w1: 'try', ipa1: '/tʃɹaɪ/', w2: 'dry', ipa2: '/dʒɹaɪ/' },
              { w1: 'trip', ipa1: '/tʃɹɪp/', w2: 'drip', ipa2: '/dʒɹɪp/' },
              { w1: 'trunk', ipa1: '/tʃɹʌŋk/', w2: 'drunk', ipa2: '/dʒɹʌŋk/' },
              { w1: 'true', ipa1: '/tʃɹuː/', w2: 'drew', ipa2: '/dʒɹuː/' }
            ]
          },
          {
            subTitle: 'Từ thông dụng chứa tr / dr',
            kind: 'single',
            items: [
              { w: 'tree', ipa: '/tʃɹiː/' }, { w: 'travel', ipa: '/ˈtʃɹævəl/' }, { w: 'street', ipa: '/stʃɹiːt/' },
              { w: 'drive', ipa: '/dʒɹaɪv/' }, { w: 'dream', ipa: '/dʒɹiːm/' }, { w: 'children', ipa: '/ˈtʃɪldʒɹən/' }
            ]
          },
          {
            subTitle: 'Câu luyện tập',
            kind: 'sentence',
            items: [
              { text: 'Try to drive the green train down the street.', ipa: '/tʃɹaɪ tə dʒɹaɪv ðə ɡɹiːn tʃɹeɪn daʊn ðə stʃɹiːt ↘/', note: 'Kết hợp cả cụm tr và dr' }
            ]
          }
        ]
      },
      {
        tag: 'ĐỒNG HÓA ÂM',
        title: '3. Đồng hóa âm (tu/t+y → /tʃ/, du/d+y → /dʒ/, s+y → /ʃ/, z+y → /ʒ/)',
        desc: 'Luyện từng từ và cụm nối đồng hóa phổ biến nhất:',
        groups: [
          {
            subTitle: 'Bên trong từ (tu → /tʃ/ & du → /dʒ/)',
            kind: 'single',
            items: [
              { w: 'actual', ipa: '/ˈæktʃuəl/' }, { w: 'situation', ipa: '/ˌsɪtʃuˈeɪʃən/' }, { w: 'natural', ipa: '/ˈnætʃɚəl/' },
              { w: 'culture', ipa: '/ˈkʌltʃɚ/' }, { w: 'education', ipa: '/ˌɛdʒəˈkeɪʃən/' }, { w: 'graduate', ipa: '/ˈɡɹædʒuət/' },
              { w: 'individual', ipa: '/ˌɪndəˈvɪdʒuəl/' }, { w: 'schedule', ipa: '/ˈskɛdʒuːl/' }
            ]
          },
          {
            subTitle: 'Nối 2 từ (t+y → /tʃ/, d+y → /dʒ/, s+y → /ʃ/, z+y → /ʒ/)',
            kind: 'single',
            items: [
              { w: 'Nice to meet you', ipa: '/naɪs tə ˈmiːtʃu/' },
              { w: 'Don\'t you know?', ipa: '/doʊntʃu noʊ ↗/' },
              { w: 'Did you go?', ipa: '/ˈdɪdʒu ɡoʊ ↗/' },
              { w: 'Would you like it?', ipa: '/ˈwʊdʒu laɪk‿ɪt ↗/' },
              { w: 'I miss you', ipa: '/aɪ ˈmɪʃu/' },
              { w: 'As you know', ipa: '/ˈæʒu noʊ/' }
            ]
          }
        ]
      },
      {
        tag: 'ĐUÔI -ED ĐẦY ĐỦ',
        title: '4. Trọn bộ Quy tắc & Ngoại lệ phát âm Đuôi -ED (/ɪd/, /t/, /d/)',
        desc: 'Dựa hoàn toàn vào âm cuối của từ gốc. Luyện riêng từng từ để Micro kiểm tra chính xác đuôi -ed:',
        groups: [
          {
            subTitle: '1) Đọc /ɪd/ (thêm 1 âm tiết — sau /t/ và /d/)',
            kind: 'single',
            items: [
              { w: 'wanted', ipa: '/ˈwɑːntɪd/' }, { w: 'needed', ipa: '/ˈniːdɪd/' }, { w: 'decided', ipa: '/dɪˈsaɪdɪd/' },
              { w: 'started', ipa: '/ˈstɑːɹtɪd/' }, { w: 'waited', ipa: '/ˈweɪtɪd/' }, { w: 'visited', ipa: '/ˈvɪzɪtɪd/' },
              { w: 'invited', ipa: '/ɪnˈvaɪtɪd/' }, { w: 'completed', ipa: '/kəmˈpliːtɪd/' }
            ]
          },
          {
            subTitle: '2) Đọc /t/ (KHÔNG thêm âm tiết — sau vô thanh /p, k, f, s, ʃ, tʃ/)',
            kind: 'single',
            items: [
              { w: 'stopped', ipa: '/stɑːpt/' }, { w: 'helped', ipa: '/hɛlpt/' }, { w: 'worked', ipa: '/wɝːkt/' },
              { w: 'liked', ipa: '/laɪkt/' }, { w: 'laughed', ipa: '/læft/' }, { w: 'passed', ipa: '/pæst/' },
              { w: 'washed', ipa: '/wɑːʃt/' }, { w: 'watched', ipa: '/wɑːtʃt/' }
            ]
          },
          {
            subTitle: '3) Đọc /d/ (KHÔNG thêm âm tiết — sau hữu thanh & nguyên âm)',
            kind: 'single',
            items: [
              { w: 'played', ipa: '/pleɪd/' }, { w: 'lived', ipa: '/lɪvd/' }, { w: 'loved', ipa: '/lʌvd/' },
              { w: 'called', ipa: '/kɔːld/' }, { w: 'cleaned', ipa: '/kliːnd/' }, { w: 'opened', ipa: '/ˈoʊpənd/' },
              { w: 'used', ipa: '/juːzd/' }, { w: 'changed', ipa: '/tʃeɪndʒd/' }
            ]
          },
          {
            subTitle: '4) Ngoại lệ Tính từ đuôi -ed luôn đọc /ɪd/',
            kind: 'single',
            items: [
              { w: 'naked', ipa: '/ˈneɪkɪd/' }, { w: 'wicked', ipa: '/ˈwɪkɪd/' }, { w: 'sacred', ipa: '/ˈseɪkɹɪd/' },
              { w: 'aged', ipa: '/ˈeɪdʒɪd/', note: 'lớn tuổi' }, { w: 'beloved', ipa: '/bɪˈlʌvɪd/' }, { w: 'crooked', ipa: '/ˈkɹʊkɪd/' }
            ]
          }
        ]
      },
      {
        tag: 'ĐUÔI -S/-ES ĐẦY ĐỦ',
        title: '5. Trọn bộ Quy tắc phát âm Đuôi -S / -ES (/ɪz/, /s/, /z/)',
        desc: 'Áp dụng cho danh từ số nhiều, động từ ngôi thứ 3 số ít và sở hữu cách:',
        groups: [
          {
            subTitle: '1) Đọc /ɪz/ (thêm 1 âm tiết — sau âm xuýt /s, z, ʃ, ʒ, tʃ, dʒ/)',
            kind: 'single',
            items: [
              { w: 'buses', ipa: '/ˈbʌsɪz/' }, { w: 'boxes', ipa: '/ˈbɑːksɪz/' }, { w: 'washes', ipa: '/ˈwɑːʃɪz/' },
              { w: 'watches', ipa: '/ˈwɑːtʃɪz/' }, { w: 'changes', ipa: '/ˈtʃeɪndʒɪz/' }, { w: 'bridges', ipa: '/ˈbɹɪdʒɪz/' },
              { w: 'oranges', ipa: '/ˈɔːɹɪndʒɪz/' }, { w: 'classes', ipa: '/ˈklæsɪz/' }
            ]
          },
          {
            subTitle: '2) Đọc /s/ (vô thanh — sau /p, t, k, f, θ/)',
            kind: 'single',
            items: [
              { w: 'stops', ipa: '/stɑːps/' }, { w: 'cups', ipa: '/kʌps/' }, { w: 'cats', ipa: '/kæts/' },
              { w: 'puts', ipa: '/pʊts/' }, { w: 'books', ipa: '/bʊks/' }, { w: 'desks', ipa: '/dɛsks/' },
              { w: 'laughs', ipa: '/læfs/' }, { w: 'months', ipa: '/mʌnθs/' }
            ]
          },
          {
            subTitle: '3) Đọc /z/ (hữu thanh rung cổ — sau nguyên âm & phụ âm hữu thanh)',
            kind: 'single',
            items: [
              { w: 'dogs', ipa: '/dɔːɡz/' }, { w: 'bags', ipa: '/bæɡz/' }, { w: 'friends', ipa: '/fɹɛndz/' },
              { w: 'loves', ipa: '/lʌvz/' }, { w: 'cars', ipa: '/kɑːɹz/' }, { w: 'plays', ipa: '/pleɪz/' },
              { w: 'movies', ipa: '/ˈmuːviz/' }, { w: 'goes', ipa: '/ɡoʊz/' }
            ]
          }
        ]
      },
      {
        tag: 'CONSONANT CLUSTERS',
        title: '6. Cụm phụ âm đầu & cuối từ (Consonant Clusters)',
        desc: 'Đọc liền mạch không chèn nguyên âm "ơ" ở giữa và bật đủ phụ âm cuối:',
        groups: [
          {
            subTitle: 'Cụm đầu từ (2 & 3 phụ âm)',
            kind: 'single',
            items: [
              { w: 'speak', ipa: '/spiːk/' }, { w: 'small', ipa: '/smɔːl/' }, { w: 'three', ipa: '/θɹiː/' },
              { w: 'street', ipa: '/stɹiːt/' }, { w: 'spring', ipa: '/spɹɪŋ/' }, { w: 'splash', ipa: '/splæʃ/' },
              { w: 'screen', ipa: '/skɹiːn/' }, { w: 'square', ipa: '/skwɛɹ/' }
            ]
          },
          {
            subTitle: 'Cụm cuối từ khó (-sts, -sks, -kts, -pts, -ldz, -kst)',
            kind: 'single',
            items: [
              { w: 'tests', ipa: '/tɛsts/' }, { w: 'lists', ipa: '/lɪsts/' }, { w: 'asks', ipa: '/æsks/' },
              { w: 'facts', ipa: '/fækts/' }, { w: 'kept', ipa: '/kɛpt/' }, { w: 'worlds', ipa: '/wɝːldz/' },
              { w: 'text', ipa: '/tɛkst/' }, { w: 'next', ipa: '/nɛkst/' }
            ]
          }
        ]
      }
    ]
  },
  {
    id: 'ch5', num: 5, icon: 'equalizer',
    title: 'Trọng âm từ',
    fullTitle: 'Chương 5: Trọng âm âm tiết trong từ (Syllable Stress)',
    desc: 'Luyện đối chiếu từng cặp từ nhấn sai đổi nghĩa, cặp Danh/Động từ, đuôi -ate, 3 nhóm hậu tố và sự dịch chuyển trọng âm.',
    type: 'rules',
    rules: [
      {
        tag: 'NHẤN SAI ĐỔI NGHĨA',
        title: '1. Các cặp từ nhấn sai trọng âm sẽ đổi hẳn nghĩa',
        desc: 'Nghe lần lượt từng cặp và nhấn cao-dài đúng âm tiết viết hoa:',
        groups: [
          {
            subTitle: 'Cặp so sánh đổi nghĩa theo trọng âm',
            kind: 'pair',
            items: [
              { w1: 'DEsert', ipa1: '/ˈdɛzɚt/ (sa mạc)', w2: 'desSERT', ipa2: '/dɪˈzɝːt/ (tráng miệng)', speak1: 'desert', speak2: 'dessert' },
              { w1: 'COMedy', ipa1: '/ˈkɑːmədi/ (hài kịch)', w2: 'comMITtee', ipa2: '/kəˈmɪdi/ (ủy ban)', speak1: 'comedy', speak2: 'committee' },
              { w1: 'CARrier', ipa1: '/ˈkæɹiɚ/ (vận chuyển)', w2: 'caREER', ipa2: '/kəˈɹɪɹ/ (sự nghiệp)', speak1: 'carrier', speak2: 'career' },
              { w1: 'CONtent', ipa1: '/ˈkɑːntɛnt/ (nội dung)', w2: 'conTENT', ipa2: '/kənˈtɛnt/ (hài lòng)', speak1: 'content', speak2: 'content' },
              { w1: 'PERsonal', ipa1: '/ˈpɝːsənəl/ (cá nhân)', w2: 'personNEL', ipa2: '/ˌpɝːsəˈnɛl/ (nhân sự)', speak1: 'personal', speak2: 'personnel' }
            ]
          }
        ]
      },
      {
        tag: 'DANH vs ĐỘNG TỪ',
        title: '2. Cặp Danh từ (nhấn 1) vs. Động từ (nhấn 2) cùng mặt chữ',
        desc: 'Danh từ nhấn mạnh âm tiết 1; Động từ nhấn âm tiết 2 (âm tiết 1 giảm về /ə/ hoặc /ɪ/):',
        groups: [
          {
            subTitle: 'Các cặp Danh từ / Động từ thông dụng nhất',
            kind: 'pair',
            items: [
              { w1: 'PREsent (n)', ipa1: '/ˈpɹɛzənt/ (quà)', w2: 'preSENT (v)', ipa2: '/pɹɪˈzɛnt/ (trình bày)', speak1: 'a present', speak2: 'to present' },
              { w1: 'REcord (n)', ipa1: '/ˈɹɛkɚd/ (bản ghi)', w2: 'reCORD (v)', ipa2: '/ɹɪˈkɔːɹd/ (ghi âm)', speak1: 'a record', speak2: 'to record' },
              { w1: 'PROject (n)', ipa1: '/ˈpɹɑːdʒɛkt/ (dự án)', w2: 'proJECT (v)', ipa2: '/pɹəˈdʒɛkt/ (chiếu)', speak1: 'a project', speak2: 'to project' },
              { w1: 'OBject (n)', ipa1: '/ˈɑːbdʒɛkt/ (đồ vật)', w2: 'obJECT (v)', ipa2: '/əbˈdʒɛkt/ (phản đối)', speak1: 'an object', speak2: 'to object' },
              { w1: 'CONtract (n)', ipa1: '/ˈkɑːntɹækt/ (hợp đồng)', w2: 'conTRACT (v)', ipa2: '/kənˈtɹækt/ (co lại)', speak1: 'a contract', speak2: 'to contract' },
              { w1: 'PERmit (n)', ipa1: '/ˈpɝːmɪt/ (giấy phép)', w2: 'perMIT (v)', ipa2: '/pɚˈmɪt/ (cho phép)', speak1: 'a permit', speak2: 'to permit' },
              { w1: 'REfund (n)', ipa1: '/ˈɹiːfʌnd/ (tiền hoàn)', w2: 'reFUND (v)', ipa2: '/ɹɪˈfʌnd/ (hoàn tiền)', speak1: 'a refund', speak2: 'to refund' },
              { w1: 'INcrease (n)', ipa1: '/ˈɪnkɹiːs/ (sự tăng)', w2: 'inCREASE (v)', ipa2: '/ɪnˈkɹiːs/ (tăng lên)', speak1: 'an increase', speak2: 'to increase' }
            ]
          }
        ]
      },
      {
        tag: 'ĐUÔI -ATE',
        title: '3. Đuôi -ate: Động từ (/eɪt/) vs. Danh từ & Tính từ (/ət/)',
        desc: 'Động từ đọc rõ /eɪt/; Danh từ & Tính từ giảm lướt thành /ət/:',
        groups: [
          {
            subTitle: 'Cặp so sánh Động từ (/eɪt/) vs. Danh/Tính từ (/ət/)',
            kind: 'pair',
            items: [
              { w1: 'to graduate (v)', ipa1: '/ˈɡɹædʒueɪt/', w2: 'a graduate (n)', ipa2: '/ˈɡɹædʒuət/', speak1: 'to graduate', speak2: 'a graduate' },
              { w1: 'to separate (v)', ipa1: '/ˈsɛpəɹeɪt/', w2: 'separate (adj)', ipa2: '/ˈsɛpɹət/', speak1: 'to separate', speak2: 'separate rooms' },
              { w1: 'to estimate (v)', ipa1: '/ˈɛstəmeɪt/', w2: 'an estimate (n)', ipa2: '/ˈɛstəmət/', speak1: 'to estimate', speak2: 'an estimate' },
              { w1: 'to duplicate (v)', ipa1: '/ˈduːpləkeɪt/', w2: 'a duplicate (n)', ipa2: '/ˈduːpləkət/', speak1: 'to duplicate', speak2: 'a duplicate' }
            ]
          },
          {
            subTitle: 'Tính từ / Danh từ đuôi -ate luôn đọc /ət/',
            kind: 'single',
            items: [
              { w: 'accurate', ipa: '/ˈækjɚət/' }, { w: 'private', ipa: '/ˈpɹaɪvət/' },
              { w: 'climate', ipa: '/ˈklaɪmət/' }, { w: 'certificate', ipa: '/sɚˈtɪfəkət/' }
            ]
          }
        ]
      },
      {
        tag: '3 NHÓM HẬU TỐ',
        title: '4. Hậu tố (Suffixes) & Tiền tố (Prefixes)',
        desc: 'Luyện từng từ điển hình của 3 nhóm hậu tố và nhóm tiền tố:',
        groups: [
          {
            subTitle: 'Nhóm 1 — Kéo trọng âm về NGAY TRƯỚC hậu tố (-tion, -ic, -ity, -ious, -graphy)',
            kind: 'single',
            items: [
              { w: 'information', ipa: '/ˌɪnfɚˈmeɪʃən/' }, { w: 'decision', ipa: '/dɪˈsɪʒən/' },
              { w: 'fantastic', ipa: '/fænˈtæstɪk/' }, { w: 'electric', ipa: '/ɪˈlɛktɹɪk/' },
              { w: 'ability', ipa: '/əˈbɪlədi/' }, { w: 'delicious', ipa: '/dɪˈlɪʃəs/' },
              { w: 'photography', ipa: '/fəˈtɑːɡɹəfi/' }, { w: 'biology', ipa: '/baɪˈɑːlədʒi/' }
            ]
          },
          {
            subTitle: 'Nhóm 2 — Hậu tố TỰ NHẬN trọng âm (-ee, -eer, -ese, -ique, -oon)',
            kind: 'single',
            items: [
              { w: 'employee', ipa: '/ɪmˌplɔɪˈiː/' }, { w: 'engineer', ipa: '/ˌɛndʒəˈnɪɹ/' },
              { w: 'volunteer', ipa: '/ˌvɑːlənˈtɪɹ/' }, { w: 'Vietnamese', ipa: '/ˌvjɛtnəˈmiːz/' },
              { w: 'unique', ipa: '/juˈniːk/' }, { w: 'afternoon', ipa: '/ˌæftɚˈnuːn/' }
            ]
          },
          {
            subTitle: 'Nhóm 3 — Tiền tố không nhận trọng âm (un-, im-, dis-, re-, pre-)',
            kind: 'single',
            items: [
              { w: 'unhappy', ipa: '/ʌnˈhæpi/' }, { w: 'impossible', ipa: '/ɪmˈpɑːsəbəl/' },
              { w: 'disagree', ipa: '/ˌdɪsəˈɡɹiː/' }, { w: 'return', ipa: '/ɹɪˈtɝːn/' },
              { w: 'prepare', ipa: '/pɹɪˈpɛɹ/' }, { w: 'mistake', ipa: '/mɪˈsteɪk/' }
            ]
          }
        ]
      },
      {
        tag: 'DỊCH CHUYỂN TRỌNG ÂM',
        title: '5. Sự dịch chuyển trọng âm trong họ từ',
        desc: 'Nghe và đọc từng cặp dịch chuyển trọng âm khi thêm hậu tố:',
        groups: [
          {
            subTitle: 'Cặp dịch chuyển trọng âm',
            kind: 'pair',
            items: [
              { w1: 'PHOtograph', ipa1: '/ˈfoʊdəɡɹæf/', w2: 'phoTOgraphy', ipa2: '/fəˈtɑːɡɹəfi/', sep: '→', speak1: 'photograph', speak2: 'photography' },
              { w1: 'eCONomy', ipa1: '/ɪˈkɑːnəmi/', w2: 'ecoNOMic', ipa2: '/ˌiːkəˈnɑːmɪk/', sep: '→', speak1: 'economy', speak2: 'economic' },
              { w1: 'FAMily', ipa1: '/ˈfæməli/', w2: 'faMILiar', ipa2: '/fəˈmɪljɚ/', sep: '→', speak1: 'family', speak2: 'familiar' },
              { w1: 'NAtion', ipa1: '/ˈneɪʃən/', w2: 'natioNALity', ipa2: '/ˌnæʃəˈnælədi/', sep: '→', speak1: 'nation', speak2: 'nationality' },
              { w1: 'POlitics', ipa1: '/ˈpɑːlətɪks/', w2: 'poliTIcian', ipa2: '/ˌpɑːləˈtɪʃən/', sep: '→', speak1: 'politics', speak2: 'politician' }
            ]
          }
        ]
      }
    ]
  },
  {
    id: 'ch6', num: 6, icon: 'record_voice_over',
    title: 'Trọng âm câu',
    fullTitle: 'Chương 6: Trọng âm cụm từ & Nhịp điệu câu (Word Stress)',
    desc: 'Mỗi cặp đối lập và cụm từ đều có thẻ nghe lần lượt và ghi âm chấm điểm riêng.',
    type: 'rules',
    rules: [
      {
        tag: 'COMPOUND NOUNS',
        title: '1. Danh từ ghép (nhấn từ 1) vs. Tính từ + Danh từ (nhấn từ 2)',
        desc: 'Nghe lần lượt từng cặp để cảm nhận sự khác biệt rõ rệt về vị trí nhấn:',
        groups: [
          {
            subTitle: 'Cặp so sánh Danh từ ghép vs. Tính từ + Danh từ',
            kind: 'pair',
            items: [
              { w1: 'HOT dog', ipa1: '/ˈhɑːt dɔːɡ/ (xúc xích)', w2: 'a hot DOG', ipa2: '/ə hɑːt ˈdɔːɡ/ (chó nóng)', speak1: 'hot dog', speak2: 'a hot dog' },
              { w1: 'BLACKboard', ipa1: '/ˈblækbɔːɹd/ (bảng đen)', w2: 'a black BOARD', ipa2: '/ə blæk ˈbɔːɹd/ (ván đen)', speak1: 'blackboard', speak2: 'a black board' },
              { w1: 'WHITE House', ipa1: '/ˈwaɪt haʊs/ (Nhà Trắng)', w2: 'a white HOUSE', ipa2: '/ə waɪt ˈhaʊs/ (nhà trắng)', speak1: 'White House', speak2: 'a white house' },
              { w1: 'GREENhouse', ipa1: '/ˈɡɹiːnhaʊs/ (nhà kính)', w2: 'a green HOUSE', ipa2: '/ə ɡɹiːn ˈhaʊs/ (nhà xanh)', speak1: 'greenhouse', speak2: 'a green house' },
              { w1: 'ENGLISH teacher', ipa1: '/ˈɪŋɡlɪʃ tiːtʃɚ/ (GV tiếng Anh)', w2: 'English TEACHer', ipa2: '/ɪŋɡlɪʃ ˈtiːtʃɚ/ (GV người Anh)', speak1: 'English teacher', speak2: 'an English teacher' }
            ]
          },
          {
            subTitle: 'Danh từ ghép thông dụng (luôn nhấn mạnh từ 1)',
            kind: 'single',
            items: [
              { w: 'AIRport', speak: 'airport', ipa: '/ˈɛɹpɔːɹt/' },
              { w: 'NOTEbook', speak: 'notebook', ipa: '/ˈnoʊtbʊk/' },
              { w: 'FOOTball', speak: 'football', ipa: '/ˈfʊt̚bɔːl/' },
              { w: 'BIRTHday', speak: 'birthday', ipa: '/ˈbɝːθdeɪ/' },
              { w: 'PASSword', speak: 'password', ipa: '/ˈpæswɝːd/' },
              { w: 'SMARTphone', speak: 'smartphone', ipa: '/ˈsmɑːɹt̚foʊn/' },
              { w: 'CREDIT card', speak: 'credit card', ipa: '/ˈkɹɛdɪt kɑːɹd/' },
              { w: 'COFFEE shop', speak: 'coffee shop', ipa: '/ˈkɔːfi ʃɑːp/' },
              { w: 'BUS stop', speak: 'bus stop', ipa: '/ˈbʌs stɑːp/' },
              { w: 'HIGH school', speak: 'high school', ipa: '/ˈhaɪ skuːl/' },
              { w: 'ICE cream', speak: 'ice cream', ipa: '/ˈaɪs kɹiːm/' }
            ]
          }
        ]
      },
      {
        tag: 'PHRASAL VERBS',
        title: '2. Cụm động từ (nhấn giới từ) vs. Danh từ ghép (nhấn động từ)',
        desc: 'Động từ nhấn giới từ phía sau; Danh từ chuyển trọng âm lên từ đầu:',
        groups: [
          {
            subTitle: 'Cặp Cụm động từ vs. Danh từ',
            kind: 'pair',
            items: [
              { w1: 'work OUT (v)', ipa1: '/wɝːk ˈaʊt/', w2: 'a WORKout (n)', ipa2: '/ə ˈwɝːkaʊt/', speak1: 'work out', speak2: 'a workout' },
              { w1: 'check IN (v)', ipa1: '/tʃɛk ˈɪn/', w2: 'CHECK-in (n)', ipa2: '/ˈtʃɛkɪn/', speak1: 'check in', speak2: 'check-in' },
              { w1: 'take OFF (v)', ipa1: '/teɪk ˈɔːf/', w2: 'TAKEoff (n)', ipa2: '/ˈteɪkɔːf/', speak1: 'take off', speak2: 'takeoff' },
              { w1: 'set UP (v)', ipa1: '/sɛd ˈʌp/', w2: 'SETup (n)', ipa2: '/ˈsɛdʌp/', speak1: 'set up', speak2: 'setup' }
            ]
          },
          {
            subTitle: 'Cụm động từ thông dụng (nhấn rõ giới từ)',
            kind: 'single',
            items: [
              { w: 'pick up', ipa: '/pɪk ˈʌp/' }, { w: 'turn off', ipa: '/tɝːn ˈɔːf/' },
              { w: 'wake up', ipa: '/weɪk ˈʌp/' }, { w: 'sit down', ipa: '/sɪt ˈdaʊn/' },
              { w: 'give up', ipa: '/ɡɪv ˈʌp/' }, { w: 'find out', ipa: '/faɪnd ˈaʊt/' }
            ]
          }
        ]
      },
      {
        tag: 'VIẾT TẮT, SỐ & TÊN',
        title: '3. Chữ viết tắt, Số đếm (-teen vs. -ty) & Tên riêng/Địa danh',
        desc: 'Nghe rõ sự khác biệt trọng âm giữa hàng chục (-ty) và nhóm mười (-teen):',
        groups: [
          {
            subTitle: 'Cặp số đếm -teen (nhấn cuối) vs. -ty (nhấn đầu)',
            kind: 'pair',
            items: [
              { w1: 'thirTEEN (13)', ipa1: '/θɝːˈtiːn/', w2: 'THIRty (30)', ipa2: '/ˈθɝːdi/', speak1: 'thirteen', speak2: 'thirty' },
              { w1: 'fourTEEN (14)', ipa1: '/fɔːɹˈtiːn/', w2: 'FORty (40)', ipa2: '/ˈfɔːɹdi/', speak1: 'fourteen', speak2: 'forty' },
              { w1: 'fifTEEN (15)', ipa1: '/fɪfˈtiːn/', w2: 'FIFty (50)', ipa2: '/ˈfɪfti/', speak1: 'fifteen', speak2: 'fifty' },
              { w1: 'sixTEEN (16)', ipa1: '/sɪksˈtiːn/', w2: 'SIXty (60)', ipa2: '/ˈsɪksti/', speak1: 'sixteen', speak2: 'sixty' },
              { w1: 'eighTEEN (18)', ipa1: '/eɪˈtiːn/', w2: 'EIGHty (80)', ipa2: '/ˈeɪdi/', speak1: 'eighteen', speak2: 'eighty' },
              { w1: 'nineTEEN (19)', ipa1: '/naɪnˈtiːn/', w2: 'NINEty (90)', ipa2: '/ˈnaɪndi/', speak1: 'nineteen', speak2: 'ninety' }
            ]
          },
          {
            subTitle: 'Chữ viết tắt & Tên riêng / Địa danh (nhấn từ/chữ cuối)',
            kind: 'single',
            items: [
              { w: 'USA', ipa: '/juː ɛs ˈeɪ/' }, { w: 'CEO', ipa: '/siː iː ˈoʊ/' }, { w: 'ATM', ipa: '/eɪ tiː ˈɛm/' },
              { w: 'New York', ipa: '/nuː ˈjɔːɹk/' }, { w: 'Los Angeles', ipa: '/lɔːs ˈændʒələs/' }, { w: 'John Smith', ipa: '/dʒɑːn ˈsmɪθ/' }
            ]
          }
        ]
      },
      {
        tag: 'GIẢM ÂM & ĐẠI TỪ',
        title: '4. Giảm âm Từ chức năng (Weak Forms) & Đại từ',
        desc: 'Lướt nhẹ từ nối và rớt âm /h/ ở đại từ để tạo nhịp điệu bản xứ:',
        groups: [
          {
            subTitle: 'Cụm giảm âm đại từ & từ nối thông dụng',
            kind: 'single',
            items: [
              { w: 'Tell him', ipa: '/ˈtɛl‿ɪm/', note: 'rớt /h/ → "Tell \'im"' },
              { w: 'Call her', ipa: '/ˈkɔːl‿ɚ/', note: 'rớt /h/ → "Call \'er"' },
              { w: 'Give them', ipa: '/ˈɡɪv‿əm/', note: 'them → /əm/' },
              { w: 'a cup of tea', ipa: '/ə kʌp‿əv tiː/', note: 'of → /əv/' },
              { w: 'bread and butter', ipa: '/bɹɛd‿ən ˈbʌdɚ/', note: 'and → /ən/' },
              { w: 'I can do it', ipa: '/aɪ kən ˈduː‿ʷɪt/', note: 'can → /kən/' }
            ]
          },
          {
            subTitle: 'Dạng mạnh (Strong Form) khi đứng cuối câu hoặc nhấn mạnh',
            kind: 'sentence',
            items: [
              { text: 'Where are you from?', ipa: '/wɛɹ‿ɚ ju ˈfɹʌm ↘/', note: '"from" đứng cuối câu đọc rõ /fɹʌm/, không giảm âm' },
              { text: 'Yes, I can!', ipa: '/jɛs ↗, aɪ ˈkæn ↘/', note: 'Nhấn khẳng định dùng dạng mạnh /kæn/' }
            ]
          }
        ]
      },
      {
        tag: 'FOCUS & CONTRASTIVE',
        title: '5. Nhóm ý (Thought Groups) & Trọng âm tương phản',
        desc: 'Luyện ngắt cụm ý và nhấn rõ từ tương phản qua Micro (hệ thống sẽ vẽ đường cao độ để kiểm tra):',
        groups: [
          {
            subTitle: 'Câu luyện Nhóm ý & Tương phản',
            kind: 'sentence',
            items: [
              { text: 'If you call me after dinner, we can talk about the plan.', ipa: '/ɪf ju ˈkɔːl mi ↗ | ˈæftɚ ˈdɪnɚ ↗ | wi kən ˈtɔːk‿əˈbaʊt ðə ˈplæn ↘/', note: 'Ngắt nhẹ thành 3 cụm ý rõ ràng' },
              { text: 'I wanted a red car, not a blue car.', ipa: '/aɪ ˈwɑːntɪd‿ə ˈɹɛd kɑːɹ ↗, nɑːd‿ə ˈbluː kɑːɹ ↘/', note: 'Nâng cao giọng mạnh ở RED và BLUE để tạo tương phản' }
            ]
          }
        ]
      }
    ]
  },
  {
    id: 'ch7', num: 7, icon: 'trending_up',
    title: 'Ngữ điệu',
    fullTitle: 'Chương 7: Ngữ điệu tiếng Anh Mỹ (Intonation)',
    desc: 'Mỗi câu mẫu tách thành 1 thẻ riêng để bạn bấm Micro kiểm tra trực tiếp đường lên/xuống giọng (Pitch F0).',
    type: 'rules',
    rules: [
      {
        tag: 'FALLING ↘',
        title: '1. Xuống giọng (Falling Intonation ↘) — Trần thuật, WH-, Mệnh lệnh, Cảm thán',
        desc: 'Đẩy cao giọng ở từ nội dung cuối rồi trượt hẳn xuống thấp (↘):',
        groups: [
          {
            subTitle: 'Luyện từng câu xuống giọng',
            kind: 'sentence',
            items: [
              { text: 'I live in Vietnam and study English every day.', ipa: '/aɪ lɪv‿ɪn ˌvjɛtˈnɑːm‿ən ˈstʌdi ˈɪŋɡlɪʃ ˈɛvɹi deɪ ↘/', note: 'Câu trần thuật — hạ thấp giọng ở "day"' },
              { text: 'What is your name?', ipa: '/wʌt‿ɪz jʊɹ neɪm ↘/', note: 'Câu hỏi WH- — hạ giọng ở "name"' },
              { text: 'Where do you live?', ipa: '/wɛɹ də ju lɪv ↘/', note: 'Câu hỏi WH- — hạ giọng ở "live"' },
              { text: 'Close the door, please.', ipa: '/kloʊz ðə dɔːɹ pliːz ↘/', note: 'Câu mệnh lệnh — xuống giọng dứt khoát' },
              { text: 'What a great idea!', ipa: '/ˈwʌdə ɡɹeɪt‿aɪˈdiːə ↘/', note: 'Câu cảm thán — nhấn cao rồi trượt xuống' }
            ]
          }
        ]
      },
      {
        tag: 'RISING ↗',
        title: '2. Lên giọng (Rising Intonation ↗) — Yes/No, Xác nhận & Câu hỏi đuôi',
        desc: 'Nâng cao độ đi lên rõ rệt ở từ cuối câu:',
        groups: [
          {
            subTitle: 'Luyện từng câu lên giọng',
            kind: 'sentence',
            items: [
              { text: 'Do you like hot coffee?', ipa: '/də ju laɪk hɑːt ˈkɔːfi ↗/', note: 'Câu hỏi Yes/No — nâng cao giọng ở "coffee"' },
              { text: 'Are you ready to start now?', ipa: '/ɑːɹ ju ˈɹɛdi tə stɑːɹt naʊ ↗/', note: 'Câu hỏi Yes/No — nâng cao giọng ở "now"' },
              { text: 'Did you finish your work?', ipa: '/ˈdɪdʒu ˈfɪnɪʃ jʊɹ wɝːk ↗/', note: 'Nâng giọng ở "work"' },
              { text: 'You speak English?', ipa: '/ju spiːk ˈɪŋɡlɪʃ ↗/', note: 'Câu xác nhận — lên giọng cuối câu' }
            ]
          }
        ]
      },
      {
        tag: 'NON-FINAL ↗',
        title: '3. Ngữ điệu chưa kết thúc: Từ dẫn, Ý bỏ lửng & Liệt kê',
        desc: 'Hơi nâng nhẹ giọng (↗) trước dấu phẩy để báo hiệu câu chưa kết thúc, rồi hạ giọng (↘) ở cuối câu:',
        groups: [
          {
            subTitle: 'Luyện từng câu chưa kết thúc & liệt kê',
            kind: 'sentence',
            items: [
              { text: 'Actually, I agree with you.', ipa: '/ˈæktʃuəli ↗, aɪ‿ʲəˈɡɹiː wɪθ ju ↘/', note: 'Từ dẫn mở đầu "Actually" lên nhẹ ↗' },
              { text: 'When I got home, it was raining.', ipa: '/wɛn‿aɪ ɡɑːt hoʊm ↗, ɪt wəz ˈɹeɪnɪŋ ↘/', note: 'Vế trước dấu phẩy lên nhẹ ↗, vế sau xuống ↘' },
              { text: 'I need apples, bananas, oranges, and milk.', ipa: '/aɪ niːd‿ˈæpəlz ↗, bəˈnænəz ↗, ˈɔːɹɪndʒɪz ↗, ən mɪlk ↘/', note: 'Liệt kê: Lên ↗ ở các mục trước, Xuống ↘ ở "milk"' }
            ]
          }
        ]
      },
      {
        tag: 'LỰA CHỌN ↗ / ↘',
        title: '4. Câu hỏi lựa chọn với "or" & Ngữ điệu lượn sóng',
        desc: 'Trước "or" lên giọng (↗), sau "or" xuống giọng (↘):',
        groups: [
          {
            subTitle: 'Luyện từng câu lựa chọn & lượn sóng',
            kind: 'sentence',
            items: [
              { text: 'Would you like coffee or tea?', ipa: '/wʊdʒu laɪk ˈkɔːfi ↗ ɔːɹ tiː ↘/', note: 'Lên giọng ↗ ở "coffee", hạ giọng ↘ ở "tea"' },
              { text: 'Should we walk, take the bus, or drive?', ipa: '/ʃʊd wi wɔːk ↗, teɪk ðə bʌs ↗, ɔːɹ dɹaɪv ↘/', note: 'Lên ↗ ở walk & bus, xuống ↘ ở drive' },
              { text: 'Well, maybe it depends.', ipa: '/wɛl ↘↗, ˈmeɪbi ↘↗ ɪt dɪˈpɛndz ↘/', note: 'Uốn giọng lượn sóng ở "Well" và "maybe" diễn tả cân nhắc' }
            ]
          }
        ]
      }
    ]
  },
  {
    id: 'ch8', num: 8, icon: 'link',
    title: 'Nói như người Mỹ',
    fullTitle: 'Chương 8: Nối âm, Viết tắt & Văn nói tự nhiên (Sound Like a True Native Speaker)',
    desc: 'Mỗi cụm nối âm, từ viết tắt và cặp chuyển đổi văn nói đều có thẻ riêng để nghe chuẩn và ghi âm kiểm tra độc lập.',
    type: 'rules',
    rules: [
      {
        tag: 'C ‿ V & C ‿ C',
        title: '1. Phụ âm nối Nguyên âm (C‿V) & Phụ âm trùng nhau (C‿C)',
        desc: 'Đọc liền cụm từ như một từ duy nhất, không ngắt hơi ở giữa:',
        groups: [
          {
            subTitle: 'Phụ âm nối Nguyên âm (C‿V)',
            kind: 'single',
            items: [
              { w: 'pick it up', ipa: '/pɪk‿ɪd‿ʌp/' }, { w: 'turn off', ipa: '/tɝːn‿ɔːf/' },
              { w: 'check in', ipa: '/tʃɛk‿ɪn/' }, { w: 'an apple', ipa: '/ə‿næpəl/' },
              { w: 'wake up', ipa: '/weɪk‿ʌp/' }, { w: 'right away', ipa: '/ɹaɪd‿əˈweɪ/' },
              { w: 'all of us', ipa: '/ɔːl‿əv‿ʌs/' }, { w: 'look at it', ipa: '/lʊk‿æd‿ɪt/' }
            ]
          },
          {
            subTitle: 'Phụ âm trùng nhau (C‿C — chỉ bật 1 lần)',
            kind: 'single',
            items: [
              { w: 'stop pushing', ipa: '/stɑːp‿pʊʃɪŋ/' }, { w: 'good day', ipa: '/ɡʊd‿deɪ/' },
              { w: 'black coffee', ipa: '/blæk‿ˈkɔːfi/' }, { w: 'bus stop', ipa: '/bʌs‿stɑːp/' },
              { w: 'big game', ipa: '/bɪɡ‿ɡeɪm/' }, { w: 'feel like', ipa: '/fiːl‿laɪk/' }
            ]
          }
        ]
      },
      {
        tag: '2 PHỤ ÂM KHÁC',
        title: '2. Nối 2 phụ âm khác nhau (Linking Two Consonants — Nhóm Stop)',
        desc: 'Chặn nhẹ âm tắc đầu tiên rồi bật thẳng phụ âm thứ 2 (không bật "tờ/đờ/pờ" ở giữa):',
        groups: [
          {
            subTitle: 'Cụm 2 âm tắc khác nhau',
            kind: 'single',
            items: [
              { w: 'good boy', ipa: '/ɡʊd̚‿bɔɪ/' }, { w: 'bad guy', ipa: '/bæd̚‿ɡaɪ/' },
              { w: 'hot coffee', ipa: '/hɑːt̚‿ˈkɔːfi/' }, { w: 'what time', ipa: '/wʌt̚‿taɪm/' },
              { w: 'stop talking', ipa: '/stɑːp̚‿ˈtɔːkɪŋ/' }, { w: 'keep going', ipa: '/kiːp̚‿ˈɡoʊɪŋ/' },
              { w: 'big cat', ipa: '/bɪɡ̚‿kæt/' }, { w: 'back door', ipa: '/bæk̚‿dɔːɹ/' }
            ]
          }
        ]
      },
      {
        tag: 'V ‿ V & TRONG TỪ',
        title: '3. Nối Nguyên âm với Nguyên âm (Giữa 2 từ & Bên trong 1 từ)',
        desc: 'Chèn nhẹ âm đệm /w/ sau nguyên âm tròn và /j/ sau nguyên âm dẹt:',
        groups: [
          {
            subTitle: 'Giữa 2 từ — Chèn /w/ (‿ʷ)',
            kind: 'single',
            items: [
              { w: 'go out', ipa: '/ɡoʊ‿ʷaʊt/' }, { w: 'do it', ipa: '/duː‿ʷɪt/' },
              { w: 'who is', ipa: '/huː‿ʷɪz/' }, { w: 'too early', ipa: '/tuː‿ʷˈɝːli/' },
              { w: 'how about', ipa: '/haʊ‿ʷəˈbaʊt/' }, { w: 'no one', ipa: '/noʊ‿ʷwʌn/' }
            ]
          },
          {
            subTitle: 'Giữa 2 từ — Chèn /j/ (‿ʲ)',
            kind: 'single',
            items: [
              { w: 'see it', ipa: '/siː‿ʲɪt/' }, { w: 'I agree', ipa: '/aɪ‿ʲəˈɡɹiː/' },
              { w: 'say it', ipa: '/seɪ‿ʲɪt/' }, { w: 'she is', ipa: '/ʃi‿ʲɪz/' },
              { w: 'we are', ipa: '/wi‿ʲɑːɹ/' }, { w: 'try again', ipa: '/tɹaɪ‿ʲəˈɡɛn/' }
            ]
          },
          {
            subTitle: 'Bên trong 1 từ (‿ʷ & ‿ʲ)',
            kind: 'single',
            items: [
              { w: 'going', ipa: '/ˈɡoʊ‿ʷɪŋ/' }, { w: 'doing', ipa: '/ˈduː‿ʷɪŋ/' },
              { w: 'graduate', ipa: '/ˈɡɹædʒu‿ʷeɪt/' }, { w: 'reality', ipa: '/ɹi‿ʲˈælədi/' },
              { w: 'idea', ipa: '/aɪˈdiː‿ʲə/' }, { w: 'create', ipa: '/kɹi‿ʲˈeɪt/' },
              { w: 'piano', ipa: '/pi‿ʲˈænoʊ/' }, { w: 'video', ipa: '/ˈvɪdi‿ʲoʊ/' }
            ]
          }
        ]
      },
      {
        tag: 'CONTRACTIONS',
        title: '4. Dạng viết tắt & Thì điều kiện rút gọn (Contractions)',
        desc: 'So sánh dạng đầy đủ và dạng rút gọn tự nhiên trong tiếng Anh Mỹ:',
        groups: [
          {
            subTitle: 'Cặp chuyển đổi viết tắt thông dụng',
            kind: 'pair',
            items: [
              { w1: 'I will', ipa1: '/aɪ wɪl/', w2: 'I\'ll', ipa2: '/aɪl/', sep: '→' },
              { w1: 'we have', ipa1: '/wi hæv/', w2: 'we\'ve', ipa2: '/wiːv/', sep: '→' },
              { w1: 'they are', ipa1: '/ðeɪ ɑːɹ/', w2: 'they\'re', ipa2: '/ðɛɹ/', sep: '→' },
              { w1: 'did not', ipa1: '/dɪd nɑːt/', w2: 'didn\'t', ipa2: '/ˈdɪdʔn̩t/', sep: '→' },
              { w1: 'would have', ipa1: '/wʊd hæv/', w2: 'would\'ve', ipa2: '/ˈwʊdəv/', sep: '→' },
              { w1: 'could have', ipa1: '/kʊd hæv/', w2: 'could\'ve', ipa2: '/ˈkʊdəv/', sep: '→' },
              { w1: 'should have', ipa1: '/ʃʊd hæv/', w2: 'should\'ve', ipa2: '/ˈʃʊdəv/', sep: '→' }
            ]
          },
          {
            subTitle: 'Câu luyện điều kiện rút gọn',
            kind: 'sentence',
            items: [
              { text: 'I would\'ve called you if I\'d known.', ipa: '/aɪ ˈwʊdəv ˈkɔːldʒu‿ʷɪf aɪd noʊn ↘/', note: 'would\'ve (/ˈwʊdəv/) + đồng hóa called+you + I\'d' }
            ]
          }
        ]
      },
      {
        tag: 'CASUAL SPEECH',
        title: '5. Văn nói tự nhiên (Casual Speech Patterns)',
        desc: 'Nghe lần lượt dạng trang trọng → dạng văn nói tự nhiên của từng cặp:',
        groups: [
          {
            subTitle: 'Cặp chuyển đổi Trang trọng → Văn nói tự nhiên',
            kind: 'pair',
            items: [
              { w1: 'going to', ipa1: '/ˈɡoʊɪŋ tə/', w2: 'gonna', ipa2: '/ˈɡʌnə/', sep: '→' },
              { w1: 'want to', ipa1: '/wɑːnt tə/', w2: 'wanna', ipa2: '/ˈwɑːnə/', sep: '→' },
              { w1: 'got to', ipa1: '/ɡɑːt tə/', w2: 'gotta', ipa2: '/ˈɡɑːdə/', sep: '→' },
              { w1: 'have to', ipa1: '/hæv tə/', w2: 'hafta', ipa2: '/ˈhæftə/', sep: '→' },
              { w1: 'kind of', ipa1: '/kaɪnd əv/', w2: 'kinda', ipa2: '/ˈkaɪndə/', sep: '→' },
              { w1: 'out of', ipa1: '/aʊt əv/', w2: 'outta', ipa2: '/ˈaʊdə/', sep: '→' },
              { w1: 'a lot of', ipa1: '/ə lɑːt əv/', w2: 'a lotta', ipa2: '/ə ˈlɑːdə/', sep: '→' },
              { w1: 'don\'t know', ipa1: '/doʊnt noʊ/', w2: 'dunno', ipa2: '/dəˈnoʊ/', sep: '→' },
              { w1: 'give me', ipa1: '/ɡɪv mi/', w2: 'gimme', ipa2: '/ˈɡɪmi/', sep: '→' },
              { w1: 'let me', ipa1: '/lɛt mi/', w2: 'lemme', ipa2: '/ˈlɛmi/', sep: '→' },
              { w1: 'what are you', ipa1: '/wʌt ɑːɹ ju/', w2: 'whatcha', ipa2: '/ˈwʌtʃə/', sep: '→' }
            ]
          }
        ]
      }
    ]
  }
];
