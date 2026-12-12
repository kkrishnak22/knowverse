// The Telugish beats of the v3 mockup, from notes/servicenow/scripting/before-you-script.te.md and the
// Condition Builder note, made a little more spoken. status: draft, drafted by Claude, to be reviewed.
//   te    the caption (Telugish, English letters), exactly what the voice says
//   say   what the Telugu voice reads: the same words in Telugu script, ONE WORD FOR EACH WORD of `te`
//         (the captions take word n's timing from word n of `say`; record-telugu.py checks the counts)
//   show  spoken words the captions join back into one written word
//   keys  words the captions hit hard
//   same  [English cue word, Telugish word]: the scenes fire on English words, so each pair says
//         which Telugish word lands at the same moment; times between pairs are stretched to fit.
// Rules for `say` (docs/making-played-lessons.md, "Telugu voice"): English words written the way a
// Telugu speaker says them, numbers written as words, commas where a speaker breathes.
// Design mockup only.
window.BEATS_TE = [
  { te: 'Scripting nerchukune mundu, daanni ela avoid cheyyalo chuddam. Enduku ani ardham chesukovadaniki, modata ServiceNow time tho paatu ela maarutundo telusukovali.',
    say: 'స్క్రిప్టింగ్ నేర్చుకునే ముందు, దాన్ని ఎలా అవాయిడ్ చెయ్యాలో చూద్దాం. ఎందుకు అని అర్థం చేసుకోవడానికి, మొదట సర్వీస్‌నౌ టైమ్ తో పాటు ఎలా మారుతుందో తెలుసుకోవాలి.',
    keys: ['avoid', 'maarutundo'],
    same: [['avoid', 'avoid'], ['why', 'enduku'], ['first', 'modata'], ['servicenow', 'servicenow'], ['over', 'maarutundo']] },
  { te: 'ServiceNow vaade prati company ki daani sonta copy vastundi, daanni instance antaru. Prati instance ki sonta web address untundi, Acme ane company ki, acme dot service now dot com laaga. Meeku kuda ServiceNow developer site nunchi free ga okati dorukutundi.',
    say: 'సర్వీస్‌నౌ వాడే ప్రతి కంపెనీ కి దాని సొంత కాపీ వస్తుంది, దాన్ని ఇన్‌స్టెన్స్ అంటారు. ప్రతి ఇన్‌స్టెన్స్ కి సొంత వెబ్ అడ్రస్ ఉంటుంది, ఆక్మీ అనే కంపెనీ కి, ఆక్మీ డాట్ సర్వీస్ నౌ డాట్ కామ్ లాగా. మీకు కూడా సర్వీస్‌నౌ డెవలపర్ సైట్ నుంచి ఫ్రీ గా ఒకటి దొరుకుతుంది.',
    show: [['acme dot service now dot com', 'acme.service-now.com']],
    keys: ['instance', 'copy', 'free'],
    same: [['copy', 'copy'], ['instance', 'instance'], ['web address', 'web address'], ['company called', 'acme ane'], ['acme dot', 'acme dot'], ['even', 'meeku kuda'], ['free', 'free']] },
  { te: 'Idi ikkada enduku mukhyam? Oka company ServiceNow lo build chesedi antha, prati rule, prati script, daani instance lone untundi. Kabatti instance maarite, daanilo unnavanni kuda daanitho paatu maarutayi.',
    say: 'ఇది ఇక్కడ ఎందుకు ముఖ్యం? ఒక కంపెనీ సర్వీస్‌నౌ లో బిల్డ్ చేసేది అంతా, ప్రతి రూల్, ప్రతి స్క్రిప్ట్, దాని ఇన్‌స్టెన్స్ లోనే ఉంటుంది. కాబట్టి ఇన్‌స్టెన్స్ మారితే, దానిలో ఉన్నవన్నీ కూడా దానితో పాటు మారుతాయి.',
    keys: ['lone', 'maarutayi'],
    same: [['everything', 'oka company'], ['every rule', 'prati rule'], ['every script', 'prati script'], ['changes', 'maarite'], ['changes#2', 'maarutayi']] },
  { te: 'Instance nijanga maarutundi, samvatsaraniki rendu saarlu. ServiceNow software ni improve chestune untundi. Samvatsaraniki rendu saarlu oka kotta version release chestundi, oka city peru tho: Xanadu, Yokohama, Zurich, ila.',
    say: 'ఇన్‌స్టెన్స్ నిజంగా మారుతుంది, సంవత్సరానికి రెండు సార్లు. సర్వీస్‌నౌ సాఫ్ట్‌వేర్ ని ఇంప్రూవ్ చేస్తూనే ఉంటుంది. సంవత్సరానికి రెండు సార్లు ఒక కొత్త వెర్షన్ రిలీజ్ చేస్తుంది, ఒక సిటీ పేరు తో: జానడూ, యోకోహామా, జ్యూరిక్, ఇలా.',
    keys: ['rendu', 'version', 'Xanadu,', 'Yokohama,', 'Zurich,'],
    same: [['change', 'maarutundi'], ['twice', 'samvatsaraniki'], ['year', 'saarlu'], ['version', 'version'], ['Xanadu', 'Xanadu'], ['Yokohama', 'Yokohama'], ['Zurich', 'Zurich'], ['so on', 'ila']] },
  { te: 'Mee instance ni kotta version ki maarchadanni upgrade antaru. Mee phone ki kotta Android leda iOS version vachinattu.',
    say: 'మీ ఇన్‌స్టెన్స్ ని కొత్త వెర్షన్ కి మార్చడాన్ని అప్‌గ్రేడ్ అంటారు. మీ ఫోన్ కి కొత్త ఆండ్రాయిడ్ లేదా ఐఓఎస్ వెర్షన్ వచ్చినట్టు.',
    keys: ['upgrade', 'phone'],
    same: [['moving', 'mee instance'], ['new version', 'kotta version'], ['upgrade', 'upgrade'], ['phone', 'phone']] },
  { te: 'Paata version lone undipovachu kada? Ledu, endukante ServiceNow fixes, security holes fixes tho saha, tana kotta versions ki matrame pamputundi. Oka version mari paatadi ayite, daaniki fixes aagipotayi, ServiceNow meeku upgrade plan chestundi. Kabatti prati company samvatsaraniki okasari upgrade chestundi, instance lo unna prati script aa upgrade gunda veltundi.',
    say: 'పాత వెర్షన్ లోనే ఉండిపోవచ్చు కదా? లేదు, ఎందుకంటే సర్వీస్‌నౌ ఫిక్సెస్, సెక్యూరిటీ హోల్స్ ఫిక్సెస్ తో సహా, తన కొత్త వెర్షన్స్ కి మాత్రమే పంపుతుంది. ఒక వెర్షన్ మరీ పాతది అయితే, దానికి ఫిక్సెస్ ఆగిపోతాయి, సర్వీస్‌నౌ మీకు అప్‌గ్రేడ్ ప్లాన్ చేస్తుంది. కాబట్టి ప్రతి కంపెనీ సంవత్సరానికి ఒకసారి అప్‌గ్రేడ్ చేస్తుంది, ఇన్‌స్టెన్స్ లో ఉన్న ప్రతి స్క్రిప్ట్ ఆ అప్‌గ్రేడ్ గుండా వెళ్తుంది.',
    keys: ['fixes,', 'kotta', 'paatadi', 'prati'],
    same: [['fixes', 'fixes'], ['security', 'security'], ['holes', 'holes'], ['newest', 'kotta versions'], ['too old', 'mari paatadi'], ['plans', 'upgrade'], ['upgrade', 'plan'], ['once', 'okasari'], ['every script', 'prati script'], ['goes', 'veltundi']] },
  { te: 'Chala saarlu mee scripts pani chestune untayi. Kaani ServiceNow kotta version lo maarchina leda teesesina daanni mee script vaadite, adi break avvochu. Phone update tarvata paata app pani cheyyakapovadam laaga.',
    say: 'చాలా సార్లు మీ స్క్రిప్ట్స్ పని చేస్తూనే ఉంటాయి. కానీ సర్వీస్‌నౌ కొత్త వెర్షన్ లో మార్చిన లేదా తీసేసిన దాన్ని మీ స్క్రిప్ట్ వాడితే, అది బ్రేక్ అవ్వొచ్చు. ఫోన్ అప్‌డేట్ తర్వాత పాత యాప్ పని చెయ్యకపోవడం లాగా.',
    keys: ['pani', 'maarchina', 'break'],
    same: [['working', 'pani chestune'], ['changed', 'maarchina'], ['break', 'break'], ['old app', 'paata app'], ['stops', 'cheyyakapovadam']] },
  { te: 'ServiceNow lo mundu nunche chala scripts untayi. Meeru vaatilo okati edit chesi unte, upgrade mee copy ni alaage vadilestundi. Ante daaniki ServiceNow kotta fixes meeku raavu. Evaro mee copy ni kotta daanitho chetto compare chesi, edi unchalo decide cheyyali.',
    say: 'సర్వీస్‌నౌ లో ముందు నుంచే చాలా స్క్రిప్ట్స్ ఉంటాయి. మీరు వాటిలో ఒకటి ఎడిట్ చేసి ఉంటే, అప్‌గ్రేడ్ మీ కాపీ ని అలాగే వదిలేస్తుంది. అంటే దానికి సర్వీస్‌నౌ కొత్త ఫిక్సెస్ మీకు రావు. ఎవరో మీ కాపీ ని కొత్త దానితో చేత్తో కంపేర్ చేసి, ఏది ఉంచాలో డిసైడ్ చెయ్యాలి.',
    keys: ['edit', 'vadilestundi.', 'fixes', 'compare'],
    same: [['many', 'chala'], ['edited', 'edit'], ['upgrade', 'upgrade'], ['leaves', 'alaage'], ['as it is', 'vadilestundi'], ['fixes', 'fixes'], ['compare', 'evaro'], ['new one', 'kotta daanitho'], ['hand', 'chetto'], ['decide', 'decide']] },
  { te: 'Kabatti prati upgrade tarvata, prati script inka sariggaa pani chestondo evaro check cheyyali. Ippudu aidu vandala scripts unna oka company ni imagine cheyyandi. Evaro aa scripts annitini test chesi, break ayinavi fix cheyyali. Daaniki weeks pattochu.',
    say: 'కాబట్టి ప్రతి అప్‌గ్రేడ్ తర్వాత, ప్రతి స్క్రిప్ట్ ఇంకా సరిగ్గా పని చేస్తోందో ఎవరో చెక్ చెయ్యాలి. ఇప్పుడు ఐదు వందల స్క్రిప్ట్స్ ఉన్న ఒక కంపెనీ ని ఇమాజిన్ చెయ్యండి. ఎవరో ఆ స్క్రిప్ట్స్ అన్నిటినీ టెస్ట్ చేసి, బ్రేక్ అయినవి ఫిక్స్ చెయ్యాలి. దానికి వీక్స్ పట్టొచ్చు.',
    show: [['aidu vandala', '500']],
    keys: ['prati', '500', 'weeks'],
    same: [['check', 'prati script'], ['500', 'aidu vandala'], ['broke', 'break ayinavi'], ['weeks', 'weeks']] },
  { te: 'Menus tho build chesina rules chala safe. Aa menus ni ServiceNow ne build chesi test chesindi, kabatti avi kotta version lo kuda pani chestayi. No code, low code logic ni debug cheyyadam, ante tappulu vetiki fix cheyyadam, upgrade cheyyadam easy ani ServiceNow docs lone undi.',
    say: 'మెనూస్ తో బిల్డ్ చేసిన రూల్స్ చాలా సేఫ్. ఆ మెనూస్ ని సర్వీస్‌నౌ నే బిల్డ్ చేసి టెస్ట్ చేసింది, కాబట్టి అవి కొత్త వెర్షన్ లో కూడా పని చేస్తాయి. నో కోడ్, లో కోడ్ లాజిక్ ని డీబగ్ చెయ్యడం, అంటే తప్పులు వెతికి ఫిక్స్ చెయ్యడం, అప్‌గ్రేడ్ చెయ్యడం ఈజీ అని సర్వీస్‌నౌ డాక్స్ లోనే ఉంది.',
    keys: ['safe.', 'test', 'debug'],
    same: [['rules', 'menus'], ['menus', 'rules'], ['safer', 'safe'], ['tested', 'test'], ['keep', 'pani chestayi'], ['debug', 'debug'], ['find', 'vetiki'], ['upgrade', 'upgrade']] },
  { te: 'Scripts ki inka rendu problems unnayi. Avi peddavi avtayi: oka chinna script padi avtundi, tarvata vanda. Inka, avasaram undakapovochu: ServiceNow kotta features add chestune untundi, kabatti konni yella kritam script kaavalsina pani, ivvala oka menu option avvochu.',
    say: 'స్క్రిప్ట్స్ కి ఇంకా రెండు ప్రాబ్లమ్స్ ఉన్నాయి. అవి పెద్దవి అవుతాయి: ఒక చిన్న స్క్రిప్ట్ పది అవుతుంది, తర్వాత వంద. ఇంకా, అవసరం ఉండకపోవచ్చు: సర్వీస్‌నౌ కొత్త ఫీచర్స్ యాడ్ చేస్తూనే ఉంటుంది, కాబట్టి కొన్ని ఏళ్ళ క్రితం స్క్రిప్ట్ కావాల్సిన పని, ఇవ్వాళ ఒక మెనూ ఆప్షన్ అవ్వొచ్చు.',
    keys: ['peddavi', 'padi', 'vanda.', 'avasaram', 'menu'],
    same: [['big', 'peddavi'], ['ten', 'padi'], ['hundred', 'vanda'], ['may not', 'undakapovochu'], ['menu option', 'menu option'], ['today', 'avvochu']] },
  { te: 'Anduke ServiceNow advice, short ga: modata no code, dropdown menus nunchi options select cheyyandi. Tarvata low code, Flow Designer lanti tools, ikkada boxes ni drag chesi connect chestaru. Chivaraga code, modati rendu cheyyalekapote matrame script raayandi.',
    say: 'అందుకే సర్వీస్‌నౌ అడ్వైస్, షార్ట్ గా: మొదట నో కోడ్, డ్రాప్‌డౌన్ మెనూస్ నుంచి ఆప్షన్స్ సెలెక్ట్ చెయ్యండి. తర్వాత లో కోడ్, ఫ్లో డిజైనర్ లాంటి టూల్స్, ఇక్కడ బాక్సెస్ ని డ్రాగ్ చేసి కనెక్ట్ చేస్తారు. చివరగా కోడ్, మొదటి రెండు చెయ్యలేకపోతే మాత్రమే స్క్రిప్ట్ రాయండి.',
    keys: ['modata', 'Tarvata', 'Chivaraga'],
    same: [['first', 'modata'], ['menus', 'menus'], ['next', 'tarvata'], ['drag', 'drag'], ['connect', 'connect'], ['last', 'chivaraga'], ['job', 'cheyyalekapote']] },
  { te: 'Idigo no code way. Incident ante edo break ayindi ani cheppe oka ticket. Prati incident ki fields untayi, Category laaga. Condition Builder ante moodu menus unna oka line: oka field, oka check, oka value. Category, is, Hardware. Tarvata Assignment group ni Hardware ki set cheyyandi. Asalu code ledu.',
    say: 'ఇదిగో నో కోడ్ వే. ఇన్సిడెంట్ అంటే ఏదో బ్రేక్ అయింది అని చెప్పే ఒక టికెట్. ప్రతి ఇన్సిడెంట్ కి ఫీల్డ్స్ ఉంటాయి, కేటగిరీ లాగా. కండిషన్ బిల్డర్ అంటే మూడు మెనూస్ ఉన్న ఒక లైన్: ఒక ఫీల్డ్, ఒక చెక్, ఒక వాల్యూ. కేటగిరీ, ఇస్, హార్డ్‌వేర్. తర్వాత అసైన్‌మెంట్ గ్రూప్ ని హార్డ్‌వేర్ కి సెట్ చెయ్యండి. అసలు కోడ్ లేదు.',
    keys: ['Incident', 'fields', 'Condition', 'Builder', 'Hardware.'],
    same: [['way', 'way'], ['incident', 'incident'], ['fields', 'fields'], ['category', 'category'], ['condition', 'condition'], ['is#4', 'ante#2'], ['field', 'field'], ['check', 'check'], ['value', 'value'], ['category#2', 'category#2'], ['hardware', 'hardware'], ['assignment', 'assignment'], ['hardware#2', 'hardware#2'], ['no code', 'asalu code']] },
  { te: 'Ippudu mee turn. Prati kotta Hardware incident Hardware team ki vellela cheyyandi. Moodu menus select cheyyandi.',
    say: 'ఇప్పుడు మీ టర్న్. ప్రతి కొత్త హార్డ్‌వేర్ ఇన్సిడెంట్ హార్డ్‌వేర్ టీమ్ కి వెళ్ళేలా చెయ్యండి. మూడు మెనూస్ సెలెక్ట్ చెయ్యండి.',
    keys: ['turn.', 'Moodu'],
    same: [] },
];
