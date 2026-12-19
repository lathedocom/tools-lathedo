// ==========================================
// 3. TỪ ĐIỂN IPA MỞ RỘNG + BỘ CHUYỂN ĐỔI G2P CHUẨN HÓA (SỬA LỖI "name" -> /neɪm/)
// ==========================================
const IPA_DICT = {
  // Đại từ, mạo từ, giới từ, từ nối
  'i':'aɪ','you':'ju','he':'hi','she':'ʃi','it':'ɪt','we':'wi','they':'ðeɪ',
  'me':'miː','him':'hɪm','her':'hɚ','us':'ʌs','them':'ðəm',
  'my':'maɪ','your':'jʊɹ','his':'hɪz','our':'aʊɚ','their':'ðɛɹ',
  'mine':'maɪn','yours':'jʊɹz','hers':'hɝːz','ours':'aʊɚz','theirs':'ðɛɹz',
  'myself':'maɪˈsɛlf','yourself':'jʊɹˈsɛlf','himself':'hɪmˈsɛlf','herself':'hɝːˈsɛlf',
  'a':'ə','an':'ən','the':'ðə','this':'ðɪs','that':'ðæt','these':'ðiːz','those':'ðoʊz',
  'is':'ɪz','am':'æm','are':'ɑːɹ','was':'wʌz','were':'wɝː','be':'biː','been':'bɪn','being':'ˈbiːɪŋ',
  'do':'duː','does':'dʌz','did':'dɪd','done':'dʌn','doing':'ˈduːɪŋ',
  'have':'hæv','has':'hæz','had':'hæd','having':'ˈhævɪŋ',
  'can':'kən',"can't":'kænt','could':'kʊd','will':'wɪl',"won't":'woʊnt','would':'wʊd','should':'ʃʊd','must':'mʌst','may':'meɪ','might':'maɪt',
  'to':'tə','for':'fɚ','of':'əv','in':'ɪn','on':'ɑːn','at':'æt','by':'baɪ','with':'wɪθ','without':'wɪˈðaʊt',
  'from':'fɹʌm','about':'əˈbaʊt','into':'ˈɪntu','out':'aʊt','up':'ʌp','down':'daʊn','off':'ɔːf','over':'ˈoʊvɚ',
  'under':'ˈʌndɚ','around':'əˈɹaʊnd','away':'əˈweɪ','through':'θɹuː','between':'bɪˈtwiːn','before':'bɪˈfɔːɹ','after':'ˈæftɚ',
  'and':'ən','or':'ɔːɹ','but':'bʌt','so':'soʊ','because':'bɪˈkɔːz','if':'ɪf','when':'wɛn','while':'waɪl','until':'ənˈtɪl',
  'what':'wʌt',"what's":'wʌts','where':'wɛɹ',"where's":'wɛɹz','why':'waɪ','who':'huː',"who's":'huːz','how':'haʊ',"how's":'haʊz','which':'wɪtʃ',
  'not':'nɑːt',"don't":'doʊnt',"doesn't":'ˈdʌzənt',"didn't":'ˈdɪdənt',"isn't":'ˈɪzənt',"aren't":'ɑːɹnt',"wasn't":'ˈwʌzənt',
  "i'm":'aɪm',"you're":'jʊɹ',"he's":'hiːz',"she's":'ʃiːz',"it's":'ɪts',"we're":'wɪɹ',"they're":'ðɛɹ',"let's":'lɛts',"that's":'ðæts',
  'yes':'jɛs','no':'noʊ','please':'pliːz','thank':'θæŋk','thanks':'θæŋks','sorry':'ˈsɑːɹi','excuse':'ɪkˈskjuːz','welcome':'ˈwɛlkəm',
  'hello':'həˈloʊ','hi':'haɪ','bye':'baɪ','goodbye':'ɡʊdˈbaɪ','hey':'heɪ',

  // Từ cực kỳ thông dụng (bao gồm name, game, same, place, face, late...)
  'name':'neɪm','same':'seɪm','game':'ɡeɪm','came':'keɪm','place':'pleɪs','face':'feɪs','space':'speɪs','case':'keɪs',
  'late':'leɪt','date':'deɪt','gate':'ɡeɪt','plate':'pleɪt','state':'steɪt','rate':'ɹeɪt','mate':'meɪt','hate':'heɪt',
  'make':'meɪk','take':'teɪk','cake':'keɪk','lake':'leɪk','wake':'weɪk','bake':'beɪk','shake':'ʃeɪk','mistake':'mɪˈsteɪk',
  'page':'peɪdʒ','age':'eɪdʒ','stage':'steɪdʒ','change':'tʃeɪndʒ','strange':'stɹeɪndʒ','safe':'seɪf','save':'seɪv','wave':'weɪv',
  'time':'taɪm','line':'laɪn','fine':'faɪn','nine':'naɪn','shine':'ʃaɪn','wine':'waɪn','life':'laɪf','wife':'waɪf','knife':'naɪf',
  'five':'faɪv','drive':'dɹaɪv','live':'lɪv','give':'ɡɪv','like':'laɪk','bike':'baɪk','hike':'haɪk','nice':'naɪs','price':'pɹaɪs',
  'rice':'ɹaɪs','ice':'aɪs','twice':'twaɪs','slice':'slaɪs','smile':'smaɪl','while':'waɪl','mile':'maɪl','file':'faɪl','style':'staɪl',
  'side':'saɪd','ride':'ɹaɪd','wide':'waɪd','hide':'haɪd','guide':'ɡaɪd','inside':'ɪnˈsaɪd','outside':'aʊtˈsaɪd','decide':'dɪˈsaɪd',
  'write':'ɹaɪt','white':'waɪt','quite':'kwaɪt','bite':'baɪt','site':'saɪt','kite':'kaɪt','polite':'pəˈlaɪt','invite':'ɪnˈvaɪt',
  'home':'hoʊm','phone':'foʊn','stone':'stoʊn','zone':'zoʊn','alone':'əˈloʊn','tone':'toʊn','bone':'boʊn','cone':'koʊn',
  'close':'kloʊz','nose':'noʊz','rose':'ɹoʊz','chose':'tʃoʊz','note':'noʊt','vote':'voʊt','quote':'kwoʊt','joke':'dʒoʊk','spoke':'spoʊk',
  'smoke':'smoʊk','broke':'bɹoʊk','woke':'woʊk','hope':'hoʊp','rope':'ɹoʊp','scope':'skoʊp','hole':'hoʊl','role':'ɹoʊl','whole':'hoʊl',
  'use':'juːz','cute':'kjuːt','huge':'hjuːdʒ','music':'ˈmjuːzɪk','future':'ˈfjuːtʃɚ','rule':'ɹuːl','june':'dʒuːn','tune':'tuːn',

  // Thời gian, số đếm, gia đình, học tập, giao tiếp
  'morning':'ˈmɔːɹnɪŋ','afternoon':'ˌæftɚˈnuːn','evening':'ˈiːvnɪŋ','night':'naɪt','today':'təˈdeɪ',
  'tomorrow':'təˈmɑːɹoʊ','yesterday':'ˈjɛstɚdeɪ','now':'naʊ','later':'ˈleɪdɚ','soon':'suːn','already':'ɔːlˈɹɛdi',
  'always':'ˈɔːlweɪz','usually':'ˈjuːʒuəli','often':'ˈɔːfən','sometimes':'ˈsʌmtaɪmz','never':'ˈnɛvɚ','ever':'ˈɛvɚ',
  'very':'ˈvɛɹi','really':'ˈɹiːli','just':'dʒʌst','only':'ˈoʊnli','also':'ˈɔːlsoʊ','too':'tuː','more':'mɔːɹ','most':'moʊst',
  'many':'ˈmɛni','much':'mʌtʃ','some':'sʌm','any':'ˈɛni','all':'ɔːl','both':'boʊθ','each':'iːtʃ','every':'ˈɛvɹi','other':'ˈʌðɚ','another':'əˈnʌðɚ',
  'one':'wʌn','two':'tuː','three':'θɹiː','four':'fɔːɹ','five':'faɪv','six':'sɪks','seven':'ˈsɛvən','eight':'eɪt','nine':'naɪn','ten':'tɛn',
  'twenty':'ˈtwɛni','thirty':'ˈθɝːdi','hundred':'ˈhʌndɹəd','thousand':'ˈθaʊzənd','first':'fɝːst','second':'ˈsɛkənd','third':'θɝːd','last':'læst','next':'nɛkst',
  'want':'wɑːnt','need':'niːd','love':'lʌv','know':'noʊ','think':'θɪŋk','believe':'bɪˈliːv','understand':'ˌʌndɚˈstænd','remember':'ɹɪˈmɛmbɚ','forget':'fɚˈɡɛt',
  'see':'siː','look':'lʊk','watch':'wɑːtʃ','hear':'hɪɹ','heard':'hɝːd','listen':'ˈlɪsən','speak':'spiːk','talk':'tɔːk','say':'seɪ','said':'sɛd','tell':'tɛl','told':'toʊld','ask':'æsk','call':'kɔːl',
  'go':'ɡoʊ','come':'kʌm','get':'ɡɛt','got':'ɡɑːt','made':'meɪd','put':'pʊt','pick':'pɪk','turn':'tɝːn','check':'tʃɛk',
  'open':'ˈoʊpən','start':'stɑːɹt','stop':'stɑːp','wait':'weɪt','help':'hɛlp','work':'wɝːk','study':'ˈstʌdi','learn':'lɝːn','practice':'ˈpɹæktɪs',
  'read':'ɹiːd','eat':'iːt','ate':'eɪt','drink':'dɹɪŋk','sleep':'sliːp','walk':'wɔːk','run':'ɹʌn','ran':'ɹæn','play':'pleɪ','leave':'liːv','left':'lɛft','meet':'miːt','met':'mɛt',
  'buy':'baɪ','bought':'bɔːt','pay':'peɪ','paid':'peɪd','find':'faɪnd','found':'faʊnd','keep':'kiːp','kept':'kɛpt','feel':'fiːl','felt':'fɛlt',
  'try':'tɹaɪ','enjoy':'ɪnˈdʒɔɪ','agree':'əˈɡɹiː','wash':'wɑːʃ','clean':'kliːn','cook':'kʊk','visit':'ˈvɪzɪt','travel':'ˈtɹævəl','move':'muːv','send':'sɛnd','sent':'sɛnt','bring':'bɹɪŋ','show':'ʃoʊ','sit':'sɪt','sat':'sæt','stand':'stænd','hold':'hoʊld',
  'water':'ˈwɔːdɚ','coffee':'ˈkɔːfi','tea':'tiː','milk':'mɪlk','juice':'dʒuːs','food':'fuːd','bread':'bɹɛd','breakfast':'ˈbɹɛkfəst','lunch':'lʌntʃ','dinner':'ˈdɪnɚ',
  'apple':'ˈæpəl','banana':'bəˈnænə','orange':'ˈɔːɹɪndʒ','fruit':'fɹuːt','sugar':'ˈʃʊɡɚ','cheese':'tʃiːz',
  'day':'deɪ','week':'wiːk','month':'mʌnθ','year':'jɪɹ','hour':'aʊɚ','minute':'ˈmɪnɪt','moment':'ˈmoʊmənt',
  'people':'ˈpiːpəl','person':'ˈpɝːsən','man':'mæn','men':'mɛn','woman':'ˈwʊmən','women':'ˈwɪmɪn','child':'tʃaɪld','children':'ˈtʃɪldɹən','boy':'bɔɪ','girl':'ɡɝːl',
  'friend':'fɹɛnd','family':'ˈfæməli','mother':'ˈmʌðɚ','father':'ˈfɑːðɚ','brother':'ˈbɹʌðɚ','sister':'ˈsɪstɚ','daughter':'ˈdɔːdɚ','son':'sʌn','parent':'ˈpɛɹənt',
  'teacher':'ˈtiːtʃɚ','doctor':'ˈdɑːktɚ','student':'ˈstuːdənt','nurse':'nɝːs','police':'pəˈliːs','athlete':'ˈæθliːt',
  'house':'haʊs','room':'ɹuːm','kitchen':'ˈkɪtʃən','school':'skuːl','college':'ˈkɑːlɪdʒ','class':'klæs','office':'ˈɔːfɪs','city':'ˈsɪdi','town':'taʊn','country':'ˈkʌntɹi','vietnam':'ˌvjɛtˈnɑːm',
  'street':'stɹiːt','road':'ɹoʊd','park':'pɑːɹk','beach':'biːtʃ','shop':'ʃɑːp','store':'stɔːɹ','station':'ˈsteɪʃən','bridge':'bɹɪdʒ','car':'kɑːɹ','bus':'bʌs','train':'tɹeɪn','boat':'boʊt',
  'book':'bʊk','paper':'ˈpeɪpɚ','pen':'pɛn','table':'ˈteɪbəl','chair':'tʃɛɹ','door':'dɔːɹ','window':'ˈwɪndoʊ','bed':'bɛd','sofa':'ˈsoʊfə','desk':'dɛsk','cup':'kʌp','bottle':'ˈbɑːdəl','box':'bɑːks','bag':'bæɡ','ticket':'ˈtɪkɪt','key':'kiː','clock':'klɑːk',
  'light':'laɪt','right':'ɹaɪt','world':'wɝːld','earth':'ɝːθ','english':'ˈɪŋɡlɪʃ','american':'əˈmɛɹɪkən','accent':'ˈæksɛnt','language':'ˈlæŋɡwɪdʒ','word':'wɝːd','sentence':'ˈsɛntəns','sound':'saʊnd','voice':'vɔɪs',
  'movie':'ˈmuːvi','story':'ˈstɔːɹi','picture':'ˈpɪktʃɚ','camera':'ˈkæmɚə','computer':'kəmˈpjuːdɚ','internet':'ˈɪnɚnɛt','project':'ˈpɹɑːdʒɛkt','job':'dʒɑːb','money':'ˈmʌni','dollar':'ˈdɑːlɚ',
  'problem':'ˈpɹɑːbləm','idea':'aɪˈdiːə','plan':'plæn','choice':'tʃɔɪs','question':'ˈkwɛstʃən','answer':'ˈænsɚ','reason':'ˈɹiːzən','information':'ˌɪnfɚˈmeɪʃən','development':'dɪˈvɛləpmənt','economy':'ɪˈkɑːnəmi','photography':'fəˈtɑːɡɹəfi',
  'weather':'ˈwɛðɚ','sun':'sʌn','rain':'ɹeɪn','cloud':'klaʊd','flower':'ˈflaʊɚ','tree':'tɹiː','leaf':'liːf','cat':'kæt','dog':'dɔːɡ','bird':'bɝːd','fish':'fɪʃ','sheep':'ʃiːp','ship':'ʃɪp',
  'good':'ɡʊd','great':'ɡɹeɪt','better':'ˈbɛdɚ','best':'bɛst','bad':'bæd','worse':'wɝːs','worst':'wɝːst',
  'big':'bɪɡ','small':'smɔːl','little':'ˈlɪdəl','new':'nuː','old':'oʊld','young':'jʌŋ','long':'lɔːŋ','short':'ʃɔːɹt','high':'haɪ','low':'loʊ',
  'hot':'hɑːt','cold':'koʊld','warm':'wɔːɹm','cool':'kuːl','easy':'ˈiːzi','hard':'hɑːɹd','fast':'fæst','slow':'sloʊ','quick':'kwɪk','early':'ˈɝːli',
  'happy':'ˈhæpi','sad':'sæd','ready':'ˈɹɛdi','busy':'ˈbɪzi','free':'fɹiː','full':'fʊl','true':'tɹuː','sure':'ʃʊɹ','clear':'klɪɹ','special':'ˈspɛʃəl','common':'ˈkɑːmən','local':'ˈloʊkəl','healthy':'ˈhɛlθi','pretty':'ˈpɹɪdi','beautiful':'ˈbjuːdəfəl','wonderful':'ˈwʌndɚfəl','important':'ɪmˈpɔːɹʔn̩t','different':'ˈdɪfɹənt','possible':'ˈpɑːsəbəl',
  'red':'ɹɛd','blue':'bluː','green':'ɡɹiːn','black':'blæk','yellow':'ˈjɛloʊ','purple':'ˈpɝːpəl','pink':'pɪŋk','silver':'ˈsɪlvɚ',
  'mountain':'ˈmaʊnʔn̩','button':'ˈbʌʔn̩','written':'ˈɹɪʔn̩','certain':'ˈsɝːʔn̩','center':'ˈsɛnɚ','interview':'ˈɪnɚvjuː','printer':'ˈpɹɪnɚ',
  'here':'hɪɹ','there':'ðɛɹ','again':'əˈɡɛn','together':'təˈɡɛðɚ','well':'wɛl','than':'ðən','then':'ðɛn','now':'naʊ','very':'ˈvɛɹi','enough':'ɪˈnʌf','nothing':'ˈnʌθɪŋ','something':'ˈsʌmθɪŋ','everything':'ˈɛvɹiθɪŋ','everyone':'ˈɛvɹiwʌn','someone':'ˈsʌmwʌn','anyone':'ˈɛniwʌn',
  'eye':'aɪ','eyes':'aɪz','head':'hɛd','mouth':'maʊθ','hand':'hænd','foot':'fʊt','feet':'fiːt','heart':'hɑːɹt','shirt':'ʃɝːt','coat':'koʊt','hat':'hæt','gift':'ɡɪft','letter':'ˈlɛdɚ','matter':'ˈmædɚ','number':'ˈnʌmbɚ','summer':'ˈsʌmɚ','winter':'ˈwɪntɚ','spring':'spɹɪŋ','fall':'fɔːl',
  // Từ bổ sung Chương 2-8
  'beer':'bɪɹ','bear':'bɛɹ','near':'nɪɹ','care':'kɛɹ','tour':'tʊɹ','pure':'pjʊɹ','fire':'faɪɚ','tired':'taɪɚd',
  'feud':'fjuːd','beauty':'ˈbjuːdi','few':'fjuː','tuesday':'ˈtuːzdeɪ','cot':'kɑːt','caught':'kɔːt','hall':'hɔːl',
  'west':'wɛst','vest':'vɛst','vine':'vaɪn','vote':'voʊt','sing':'sɪŋ','singer':'ˈsɪŋɚ','finger':'ˈfɪŋɡɚ','thing':'θɪŋ','thin':'θɪn',
  'tree':'tʃɹiː','dream':'dʒɹiːm','dress':'dʒɹɛs','actual':'ˈæktʃuəl','actually':'ˈæktʃuəli','situation':'ˌsɪtʃuˈeɪʃən','natural':'ˈnætʃɚəl',
  'education':'ˌɛdʒəˈkeɪʃən','graduate':'ˈɡɹædʒueɪt','separate':'ˈsɛpəɹeɪt','estimate':'ˈɛstəmeɪt',
  'desert':'ˈdɛzɚt','dessert':'dɪˈzɝːt','comedy':'ˈkɑːmədi','committee':'kəˈmɪdi','career':'kəˈɹɪɹ','carrier':'ˈkæɹiɚ',
  'present':'ˈpɹɛzənt','record':'ˈɹɛkɚd','object':'ˈɑːbdʒɛkt','fantastic':'fænˈtæstɪk','electric':'ɪˈlɛktɹɪk','ability':'əˈbɪlədi',
  'employee':'ɪmˌplɔɪˈiː','engineer':'ˌɛndʒəˈnɪɹ','vietnamese':'ˌvjɛtnəˈmiːz','photograph':'ˈfoʊdəɡɹæf','photographic':'ˌfoʊdəˈɡɹæfɪk','economic':'ˌiːkəˈnɑːmɪk',
  'blackboard':'ˈblækbɔːɹd','greenhouse':'ˈɡɹiːnhaʊs','notebook':'ˈnoʊtbʊk','airport':'ˈɛɹpɔːɹt','workout':'ˈwɝːkaʊt',
  'thirteen':'θɝːˈtiːn','fourteen':'fɔːɹˈtiːn','forty':'ˈfɔːɹdi','gonna':'ˈɡʌnə','wanna':'ˈwɑːnə','gotta':'ˈɡɑːdə','hafta':'ˈhæftə','kinda':'ˈkaɪndə','dunno':'dəˈnoʊ',
  'reality':'ɹiˈælədi','create':'kɹiˈeɪt','maybe':'ˈmeɪbi','depends':'dɪˈpɛndz',
  // Từ bổ sung đầy đủ từ Mặt chữ thường gặp (Spelling Patterns)
  'actor':'ˈæktɚ', 'aunt':'ænt', 'autumn':'ˈɔːdəm', 'back':'bæk', 'bank':'bæŋk', 'bathe':'beɪð',
  'bell':'bɛl', 'blood':'blʌd', 'boutique':'buːˈtiːk', 'break':'bɹeɪk', 'brought':'bɹɔːt', 'buzz':'bʌz',
  'calm':'kɑːm', 'carry':'ˈkæɹi', 'catch':'kætʃ', 'champagne':'ʃæmˈpeɪn', 'chef':'ʃɛf', 'color':'ˈkʌlɚ',
  'complete':'kəmˈpliːt', 'discussion':'dɪˈskʌʃən', 'dogs':'dɔːɡz', 'draw':'dɹɔː', 'elephant':'ˈɛləfənt', 'energy':'ˈɛnɚdʒi',
  'essential':'ɪˈsɛnʃəl', 'flew':'fluː', 'flood':'flʌd', 'fly':'flaɪ', 'focus':'ˈfoʊkəs', 'general':'ˈdʒɛnɚəl',
  'giant':'ˈdʒaɪənt', 'glass':'ɡlæs', 'goes':'ɡoʊz', 'going':'ˈɡoʊɪŋ', 'grammar':'ˈɡɹæmɚ', 'guitar':'ɡɪˈtɑːɹ',
  'gym':'dʒɪm', 'happen':'ˈhæpən', 'headache':'ˈhɛdeɪk', 'hurt':'hɝːt', 'jazz':'dʒæz', 'joyful':'ˈdʒɔɪfəl',
  'knew':'nuː', 'law':'lɔː', 'lie':'laɪ', 'listening':'ˈlɪsənɪŋ', 'loves':'lʌvz', 'luck':'lʌk',
  'machine':'məˈʃiːn', 'memory':'ˈmɛməɹi', 'mind':'maɪnd', 'miss':'mɪs', 'mission':'ˈmɪʃən', 'moon':'muːn',
  'nature':'ˈneɪtʃɚ', 'obey':'oʊˈbeɪ', 'once':'wʌns', 'pain':'peɪn', 'palm':'pɑːm', 'pencil':'ˈpɛnsəl',
  'photo':'ˈfoʊdoʊ', 'pie':'paɪ', 'pizza':'ˈpiːtsə', 'plays':'pleɪz', 'pull':'pʊl', 'push':'pʊʃ',
  'receive':'ɹɪˈsiːv', 'rhythm':'ˈɹɪðəm', 'saw':'sɔː', 'says':'sɛz', 'scene':'siːn', 'serve':'sɝːv',
  'session':'ˈsɛʃən', 'soap':'soʊp', 'social':'ˈsoʊʃəl', 'soup':'suːp', 'speaking':'ˈspiːkɪŋ', 'steak':'steɪk',
  'stomach':'ˈstʌmək', 'stopped':'stɑːpt', 'suggestion':'səɡˈdʒɛstʃən', 'suit':'suːt', 'system':'ˈsɪstəm', 'technique':'tɛkˈniːk',
  'term':'tɝːm', 'thick':'θɪk', 'thought':'θɔːt', 'tie':'taɪ', 'tissue':'ˈtɪʃuː', 'toe':'toʊ',
  'touch':'tʌtʃ', 'tough':'tʌf', 'toy':'tɔɪ', 'uncle':'ˈʌŋkəl', 'unique':'juˈniːk', 'washed':'wɑːʃt',
  'weight':'weɪt', 'wolf':'wʊlf', 'worked':'wɝːkt', 'working':'ˈwɝːkɪŋ', 'worry':'ˈwɝːi', 'wrap':'ɹæp',
  'wrong':'ɹɔːŋ', 'zoo':'zuː'
};

const FUNCTION_WORDS = new Set([
  'a','an','the','to','for','of','in','on','at','and','or','but','is','am','are','was','were',
  'do','does','did','can','could','will','would','should','have','has','had','you','he','she','it','we','they','my','your','his','her','our','their','that','than','as'
]);
const YES_NO_STARTERS = new Set(['do','does','did','is','am','are','was','were','can','could','will','would','should','have','has','had','may']);
const WH_STARTERS = new Set(['what','where','when','why','who','whom','whose','which','how']);

function addEndingEdIPA(baseIpa) {
  if (/[td]$/.test(baseIpa)) return baseIpa + 'ɪd';
  if (/(p|k|f|s|ʃ|tʃ|θ)$/.test(baseIpa)) return baseIpa + 't';
  return baseIpa + 'd';
}

function addEndingSIPA(baseIpa) {
  if (/(s|z|ʃ|ʒ|tʃ|dʒ)$/.test(baseIpa)) return baseIpa + 'ɪz';
  if (/(p|t|k|f|θ)$/.test(baseIpa)) return baseIpa + 's';
  return baseIpa + 'z';
}

function fallbackWordToIPA(word) {
  let w = word.toLowerCase().replace(/[^a-z']/g, '');
  if (!w) return '';
  if (IPA_DICT[w]) return IPA_DICT[w];

  // 1. Tách hậu tố hình thái (-ed, -s/-es, -ing, -ly) nếu từ gốc có trong từ điển
  if (w.endsWith('ed') && w.length > 3) {
    const r1 = w.slice(0, -2);
    const r2 = w.slice(0, -1); // e.g. liked -> like
    const r3 = (r1.length > 2 && r1.slice(-1) === r1.slice(-2, -1)) ? r1.slice(0, -1) : ''; // stopped -> stop
    const r4 = w.endsWith('ied') ? w.slice(0, -3) + 'y' : '';
    const base = IPA_DICT[r1] || IPA_DICT[r2] || (r3 && IPA_DICT[r3]) || (r4 && IPA_DICT[r4]);
    if (base) return addEndingEdIPA(base);
  }
  if (w.endsWith('es') && w.length > 3) {
    const r1 = w.slice(0, -2);
    const r2 = w.slice(0, -1);
    const r3 = w.endsWith('ies') ? w.slice(0, -3) + 'y' : '';
    const base = IPA_DICT[r1] || IPA_DICT[r2] || (r3 && IPA_DICT[r3]);
    if (base) return addEndingSIPA(base);
  }
  if (w.endsWith('s') && !w.endsWith('ss') && w.length > 2) {
    const r1 = w.slice(0, -1);
    if (IPA_DICT[r1]) return addEndingSIPA(IPA_DICT[r1]);
  }
  if (w.endsWith('ing') && w.length > 4) {
    const r1 = w.slice(0, -3);
    const r2 = r1 + 'e';
    const r3 = (r1.length > 2 && r1.slice(-1) === r1.slice(-2, -1)) ? r1.slice(0, -1) : '';
    const base = IPA_DICT[r1] || IPA_DICT[r2] || (r3 && IPA_DICT[r3]);
    if (base) return base + 'ɪŋ';
  }
  if (w.endsWith('ly') && w.length > 3) {
    const r1 = w.slice(0, -2);
    if (IPA_DICT[r1]) return IPA_DICT[r1] + 'li';
  }

  // 2. Quy tắc G2P chuẩn hóa cho từ chưa có trong từ điển (xử lý Magic-E, tổ hợp nguyên âm/phụ âm)
  let s = w;
  // Âm câm đầu từ
  s = s.replace(/^kn/, 'n').replace(/^wr/, 'ɹ').replace(/^wh/, 'w');
  // Đuôi đặc trưng
  s = s.replace(/tion$/, 'ʃən').replace(/sion$/, 'ʒən').replace(/ture$/, 'tʃɚ').replace(/ing$/, 'ɪŋ').replace(/ness$/, 'nəs').replace(/ment$/, 'mənt');
  // Magic E (CVCe): name -> neɪm, time -> taɪm, home -> hoʊm, cute -> kjuːt, these -> ðiːz
  s = s.replace(/a([bcdfghjklmnpqrstvwxyz])e$/, 'eɪ$1');
  s = s.replace(/i([bcdfghjklmnpqrstvwxyz])e$/, 'aɪ$1');
  s = s.replace(/o([bcdfghjklmnpqrstvwxyz])e$/, 'oʊ$1');
  s = s.replace(/u([bcdfghjklmnpqrstvwxyz])e$/, 'uː$1');
  s = s.replace(/e([bcdfghjklmnpqrstvwxyz])e$/, 'iː$1');
  // Tổ hợp phụ âm
  s = s.replace(/tch/g, 'tʃ').replace(/dge/g, 'dʒ').replace(/sh/g, 'ʃ').replace(/ch/g, 'tʃ').replace(/th/g, 'θ').replace(/ph/g, 'f').replace(/ck/g, 'k').replace(/ng/g, 'ŋ').replace(/qu/g, 'kw');
  // Tổ hợp nguyên âm
  s = s.replace(/igh/g, 'aɪ').replace(/ee|ea/g, 'iː').replace(/oo/g, 'uː').replace(/ai|ay/g, 'eɪ').replace(/oa/g, 'oʊ').replace(/ou|ow/g, 'aʊ').replace(/oi|oy/g, 'ɔɪ').replace(/au|aw/g, 'ɔː');
  // R-controlled vowels
  s = s.replace(/er$|or$/g, 'ɚ').replace(/ir|ur|er/g, 'ɝː').replace(/ar/g, 'ɑːɹ').replace(/or/g, 'ɔːɹ');
  // Chữ cái đơn còn lại
  s = s.replace(/c(?=[eiy])/g, 's').replace(/c/g, 'k').replace(/x/g, 'ks').replace(/y$/g, 'i').replace(/r/g, 'ɹ');
  s = s.replace(/e$/, '');
  return s || w;
}

function endsWithVowelSound(ipa) { return /[iɪeɛæɑɔʌəɝɚʊuoː]$/.test(ipa); }
function startsWithVowelSound(ipa) { return /^[ˈˌ]?[iɪeɛæɑɔʌəɝɚʊuo]/.test(ipa); }
function endsWithRoundVowel(ipa) { return /(uː|oʊ|aʊ|ʊ)$/.test(ipa); }
function endsWithSpreadVowel(ipa) { return /(iː|eɪ|aɪ|ɔɪ|i)$/.test(ipa); }

function analyzeFreeText() {
  const raw = document.getElementById('customPhraseInput').value.trim();
  const outEl = document.getElementById('freeAnalyzerOutput');
  if (!raw) {
    outEl.innerHTML = '<div style="color:var(--text-muted); font-size:13.5px;">Nhập từ, cụm từ hoặc câu tiếng Anh phía trên để xem phân tích phiên âm IPA, ngữ điệu và nối âm.</div>';
    return;
  }

  const tokens = raw.split(/\s+/).filter(Boolean);
  const wordInfos = tokens.map(tok => {
    const clean = tok.toLowerCase().replace(/[^a-z']/g, '');
    const punct = tok.replace(/[a-zA-Z']/g, '');
    const ipa = fallbackWordToIPA(clean);
    return { raw: tok, clean, punct, ipa };
  });

  const firstClean = wordInfos[0]?.clean || '';
  const hasQuestion = raw.includes('?');
  const hasComma = raw.includes(',');
  let endArrow = '↘';
  let toneExplanation = [];

  if (tokens.length === 1) {
    endArrow = '↘';
    toneExplanation.push('Đọc từ đơn lẻ: Nhấn rõ âm tiết mang dấu trọng âm (ˈ), hạ nhẹ giọng cuối từ (↘).');
  } else if (hasQuestion && YES_NO_STARTERS.has(firstClean)) {
    endArrow = '↗';
    toneExplanation.push('<strong>Câu hỏi Yes/No</strong> (bắt đầu bằng "' + wordInfos[0].raw + '"): <strong>Lên giọng (↗)</strong> ở từ cuối câu.');
  } else if (hasQuestion && WH_STARTERS.has(firstClean)) {
    endArrow = '↘';
    toneExplanation.push('<strong>Câu hỏi WH-</strong> (bắt đầu bằng "' + wordInfos[0].raw + '"): <strong>Xuống giọng (↘)</strong> tự nhiên ở cuối câu.');
  } else if (hasQuestion) {
    endArrow = '↗';
    toneExplanation.push('Câu hỏi xác nhận: <strong>Lên giọng (↗)</strong> ở cuối câu.');
  } else {
    endArrow = '↘';
    toneExplanation.push('<strong>Câu trần thuật / Cụm từ</strong>: <strong>Xuống giọng (↘)</strong> ở từ mang nội dung cuối cùng.');
  }

  if (hasComma) {
    toneExplanation.push('Có dấu phẩy ngắt ý / liệt kê: <strong>Lên nhẹ giọng (↗)</strong> trước dấu phẩy.');
  }

  const reducedFound = wordInfos.filter(w => FUNCTION_WORDS.has(w.clean)).map(w => w.clean);
  if (reducedFound.length) {
    const uniqueRed = [...new Set(reducedFound)].slice(0, 5);
    toneExplanation.push('Giảm âm đọc lướt các từ chức năng: <strong>' + uniqueRed.join(', ') + '</strong>.');
  }

  let ipaParts = [];
  let linkTips = [];

  for (let i = 0; i < wordInfos.length; i++) {
    const cur = wordInfos[i];
    const next = wordInfos[i + 1];
    let connector = ' ';

    if (next && (next.clean === 'you' || next.clean === 'your')) {
      if (cur.clean.endsWith('t') || cur.ipa.endsWith('t')) {
        linkTips.push(`<strong>Đồng hóa âm:</strong> "${cur.raw} ${next.raw}" → nối thành <strong>/tʃ/</strong> ("-chu / -chɚ").`);
        connector = '<span class="link-mark">‿</span>';
      } else if (cur.clean.endsWith('d') || cur.ipa.endsWith('d')) {
        linkTips.push(`<strong>Đồng hóa âm:</strong> "${cur.raw} ${next.raw}" → nối thành <strong>/dʒ/</strong> ("-ju / -jɚ").`);
        connector = '<span class="link-mark">‿</span>';
      }
    }

    if (next && connector === ' ' && !cur.punct.includes(',') && !cur.punct.includes('.')) {
      const curEndsV = endsWithVowelSound(cur.ipa);
      const nextStartsV = startsWithVowelSound(next.ipa);
      const lastChar = cur.ipa.slice(-1);
      const firstNextChar = next.ipa.replace(/^[ˈˌ]/, '').slice(0, 1);

      if (!curEndsV && nextStartsV) {
        connector = '<span class="link-mark">‿</span>';
        linkTips.push(`<strong>Phụ âm ‿ Nguyên âm:</strong> "${cur.raw} ‿ ${next.raw}" — nối phụ âm cuối sang nguyên âm đầu.`);
      } else if (curEndsV && nextStartsV) {
        if (endsWithRoundVowel(cur.ipa)) {
          connector = '<span class="link-mark">‿ʷ</span>';
          linkTips.push(`<strong>Chèn âm đệm /w/:</strong> "${cur.raw} ‿ʷ ${next.raw}" — chu tròn môi chuyển sang từ sau.`);
        } else if (endsWithSpreadVowel(cur.ipa)) {
          connector = '<span class="link-mark">‿ʲ</span>';
          linkTips.push(`<strong>Chèn âm đệm /j/:</strong> "${cur.raw} ‿ʲ ${next.raw}" — thêm nhẹ âm "y" giữa 2 nguyên âm.`);
        }
      } else if (!curEndsV && !nextStartsV && lastChar === firstNextChar && /[pbtdkgfvszmnl]/.test(lastChar)) {
        connector = '<span class="link-mark">‿</span>';
        linkTips.push(`<strong>Phụ âm trùng nhau:</strong> "${cur.raw} ‿ ${next.raw}" — giữ hơi ở /${lastChar}/ rồi bật 1 lần.`);
      }
    }

    if (['water','better','city','little','bottle','computer','later','matter'].includes(cur.clean)) {
      linkTips.push(`<strong>Flap T:</strong> "${cur.raw}" đọc chữ "t" lướt nhẹ như <strong>/d/</strong> (<span class="ipa-font">/${cur.ipa}/</span>).`);
    }

    let piece = cur.ipa;
    if (cur.punct.includes(',')) piece += ' <span class="intonation-arrow arrow-up">↗</span>,';
    ipaParts.push(piece + (i < wordInfos.length - 1 ? connector : ''));
  }

  const endBadge = endArrow === '↗'
    ? '<span class="intonation-arrow arrow-up">↗ Lên giọng</span>'
    : '<span class="intonation-arrow arrow-down">↘ Xuống giọng</span>';

  if (linkTips.length === 0) {
    linkTips.push('Không có vị trí nối âm bắt buộc giữa các từ; tập trung nhấn rõ trọng âm và bật phụ âm cuối.');
  }

  outEl.innerHTML = `
    <div>
      <div style="font-size:12px; font-weight:700; color:var(--text-muted); margin-bottom:5px;">Phiên âm IPA cả câu (kèm ký hiệu nối âm ‿ và hướng giọng):</div>
      <div class="analyzer-ipa-line ipa-font">/ ${ipaParts.join('')} / ${endBadge}</div>
    </div>
    <div class="analyzer-grid">
      <div class="analyzer-card">
        <h4><span class="msr msr-sm" style="color:var(--blue);">equalizer</span> Hướng dẫn Ngữ điệu & Trọng âm</h4>
        <ul class="analyzer-list">${toneExplanation.map(t => `<li>${t}</li>`).join('')}</ul>
      </div>
      <div class="analyzer-card">
        <h4><span class="msr msr-sm" style="color:var(--brand);">link</span> Vị trí Nối âm & Biến âm cần chú ý</h4>
        <ul class="analyzer-list">${linkTips.slice(0, 5).map(t => `<li>${t}</li>`).join('')}</ul>
      </div>
    </div>
  `;
}
