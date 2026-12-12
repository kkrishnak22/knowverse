// The Telugish beats of "Before you script", from notes/servicenow/scripting/before-you-script.te.md and the
// Condition Builder note, made a little more spoken. status: draft, drafted by Claude, to be reviewed.
//   te    the caption (Telugish, English letters), exactly what the voice says
//   say   what the Telugu voice reads: the same words in Telugu script, ONE WORD FOR EACH WORD of `te`
//         (the captions take word n's timing from word n of `say`; tools/voice/record-film-telugu.py checks the counts)
//   show  spoken words the captions join back into one written word
//   keys  words the captions hit hard
//   same  [English cue word, Telugish word]: the scenes fire on English words, so each pair says
//         which Telugish word lands at the same moment; times between pairs are stretched to fit.
// Rules for `say` (docs/making-played-lessons.md, "Telugu voice"): English words written the way a
// Telugu speaker says them, numbers written as words, commas where a speaker breathes.

export const TELUGISH_BEATS = [
  { te: 'Manchi ServiceNow developers veelainantha varaku scripts raayaru. Enduku ani telusukovadaniki, modata ServiceNow time tho paatu ela maarutundo chuddam.',
    say: 'మంచి సర్వీస్‌నౌ డెవలపర్స్ వీలైనంత వరకు స్క్రిప్ట్స్ రాయరు. ఎందుకు అని తెలుసుకోవడానికి, మొదట సర్వీస్‌నౌ టైమ్ తో పాటు ఎలా మారుతుందో చూద్దాం.',
    keys: ['veelainantha', 'maarutundo'],
    same: [['avoid', 'veelainantha'], ['why', 'enduku'], ['first', 'modata'], ['servicenow#2', 'servicenow#2'], ['over', 'maarutundo']] },
  { te: 'ServiceNow vaade prati company ki oka sonta copy vastundi. Aa copy ni instance antaru. Prati instance ki sonta web address untundi. Google ki instance unte, aa address google dot service now dot com avvochu. Zudio ki aite, zudio dot service now dot com avvochu. Meeku kuda ServiceNow developer site nunchi free ga oka instance dorukutundi.',
    say: 'సర్వీస్‌నౌ వాడే ప్రతి కంపెనీ కి ఒక సొంత కాపీ వస్తుంది. ఆ కాపీ ని ఇన్‌స్టెన్స్ అంటారు. ప్రతి ఇన్‌స్టెన్స్ కి సొంత వెబ్ అడ్రస్ ఉంటుంది. గూగుల్ కి ఇన్‌స్టెన్స్ ఉంటే, ఆ అడ్రస్ గూగుల్ డాట్ సర్వీస్ నౌ డాట్ కామ్ అవ్వొచ్చు. జూడియో కి అయితే, జూడియో డాట్ సర్వీస్ నౌ డాట్ కామ్ అవ్వొచ్చు. మీకు కూడా సర్వీస్‌నౌ డెవలపర్ సైట్ నుంచి ఫ్రీ గా ఒక ఇన్‌స్టెన్స్ దొరుకుతుంది.',
    show: [['google dot service now dot com', 'google.service-now.com'], ['zudio dot service now dot com', 'zudio.service-now.com']],
    keys: ['instance', 'copy', 'free'],
    same: [['copy', 'copy'], ['instance', 'instance'], ['web address', 'web address'], ['google dot', 'google dot'], ['for zudio', 'zudio ki'], ['zudio dot', 'zudio dot'], ['even', 'meeku kuda'], ['free', 'free']] },
  { te: 'Idi ikkada enduku mukhyam? Oka company ServiceNow lo build chesedi antha, prati rule, prati script, aa company instance lone untundi. Kabatti instance maarite, andulo unnavanni kuda instance tho paatu maarutayi.',
    say: 'ఇది ఇక్కడ ఎందుకు ముఖ్యం? ఒక కంపెనీ సర్వీస్‌నౌ లో బిల్డ్ చేసేది అంతా, ప్రతి రూల్, ప్రతి స్క్రిప్ట్, ఆ కంపెనీ ఇన్‌స్టెన్స్ లోనే ఉంటుంది. కాబట్టి ఇన్‌స్టెన్స్ మారితే, అందులో ఉన్నవన్నీ కూడా ఇన్‌స్టెన్స్ తో పాటు మారుతాయి.',
    keys: ['lone', 'maarutayi'],
    same: [['everything', 'oka company'], ['every rule', 'prati rule'], ['every script', 'prati script'], ['changes', 'maarite'], ['changes#2', 'maarutayi']] },
  { te: 'Instance nijanga maarutundi, samvatsaraniki rendu saarlu. ServiceNow tana software ni improve chestune untundi, samvatsaraniki rendu saarlu oka kotta version release chestundi. Prati version ki Xanadu, Yokohama, Zurich, Australia, ila oka place peru pedataru.',
    say: 'ఇన్‌స్టెన్స్ నిజంగా మారుతుంది, సంవత్సరానికి రెండు సార్లు. సర్వీస్‌నౌ తన సాఫ్ట్‌వేర్ ని ఇంప్రూవ్ చేస్తూనే ఉంటుంది, సంవత్సరానికి రెండు సార్లు ఒక కొత్త వెర్షన్ రిలీజ్ చేస్తుంది. ప్రతి వెర్షన్ కి జానడూ, యోకోహామా, జ్యూరిక్, ఆస్ట్రేలియా, ఇలా ఒక ప్లేస్ పేరు పెడతారు.',
    keys: ['rendu', 'version', 'Xanadu,', 'Yokohama,', 'Zurich,', 'Australia,'],
    same: [['change', 'maarutundi'], ['twice', 'samvatsaraniki'], ['year', 'saarlu'], ['version', 'version'], ['Xanadu', 'Xanadu'], ['Yokohama', 'Yokohama'], ['Zurich', 'Zurich'], ['Australia', 'Australia'], ['so on', 'ila']] },
  { te: 'Mee instance ni kotta version ki maarchadanni upgrade antaru. Mee phone ki kotta Android leda iOS version vachinatte idi kuda.',
    say: 'మీ ఇన్‌స్టెన్స్ ని కొత్త వెర్షన్ కి మార్చడాన్ని అప్‌గ్రేడ్ అంటారు. మీ ఫోన్ కి కొత్త ఆండ్రాయిడ్ లేదా ఐఓఎస్ వెర్షన్ వచ్చినట్టే ఇది కూడా.',
    keys: ['upgrade', 'phone'],
    same: [['moving', 'mee instance'], ['new version', 'kotta version'], ['upgrade', 'upgrade'], ['phone', 'phone']] },
  { te: 'Paata version lone undipovachu kada? ServiceNow tana fixes anni, security holes fixes tho saha, kotta versions ki matrame pamputundi. Oka version mari paatadi ayite, aa version ki fixes raavadam aagipotundi, appudu ServiceNow meeku upgrade plan chestundi. Anduke prati company samvatsaraniki okasari upgrade chestundi. Instance lo unna prati script aa upgrade lo nunchi veltundi.',
    say: 'పాత వెర్షన్ లోనే ఉండిపోవచ్చు కదా? సర్వీస్‌నౌ తన ఫిక్సెస్ అన్నీ, సెక్యూరిటీ హోల్స్ ఫిక్సెస్ తో సహా, కొత్త వెర్షన్స్ కి మాత్రమే పంపుతుంది. ఒక వెర్షన్ మరీ పాతది అయితే, ఆ వెర్షన్ కి ఫిక్సెస్ రావడం ఆగిపోతుంది, అప్పుడు సర్వీస్‌నౌ మీకు అప్‌గ్రేడ్ ప్లాన్ చేస్తుంది. అందుకే ప్రతి కంపెనీ సంవత్సరానికి ఒకసారి అప్‌గ్రేడ్ చేస్తుంది. ఇన్‌స్టెన్స్ లో ఉన్న ప్రతి స్క్రిప్ట్ ఆ అప్‌గ్రేడ్ లో నుంచి వెళ్తుంది.',
    keys: ['fixes,', 'kotta', 'paatadi', 'prati'],
    same: [['fixes', 'fixes'], ['security', 'security'], ['holes', 'holes'], ['newest', 'kotta versions'], ['too old', 'mari paatadi'], ['plans', 'upgrade'], ['upgrade', 'plan'], ['once', 'okasari'], ['every script', 'prati script'], ['goes', 'veltundi']] },
  { te: 'Chala saarlu mee scripts pani chestune untayi. Kaani mee script vaade oka ServiceNow bhaagaanni kotta version lo ServiceNow maarchite leda teesesthe, mee script break avvochu, phone update tarvata paata app pani cheyyakapoyinattu.',
    say: 'చాలా సార్లు మీ స్క్రిప్ట్స్ పని చేస్తూనే ఉంటాయి. కానీ మీ స్క్రిప్ట్ వాడే ఒక సర్వీస్‌నౌ భాగాన్ని కొత్త వెర్షన్ లో సర్వీస్‌నౌ మార్చితే లేదా తీసేస్తే, మీ స్క్రిప్ట్ బ్రేక్ అవ్వొచ్చు, ఫోన్ అప్‌డేట్ తర్వాత పాత యాప్ పని చెయ్యకపోయినట్టు.',
    keys: ['pani', 'maarchite', 'break'],
    same: [['working', 'pani chestune'], ['changed', 'maarchite'], ['break', 'break'], ['old app', 'paata app'], ['stops', 'cheyyakapoyinattu']] },
  { te: 'ServiceNow lo mundu nunche chala scripts untayi. Meeru vaatilo okati edit chesi unte, upgrade mee copy ni alaage vadilestundi. Ante aa script ki ServiceNow pampe kotta fixes meeku raavu. Evaro okaru mee copy ni ServiceNow kotta copy tho chetto compare chesi, edi unchalo decide cheyyali.',
    say: 'సర్వీస్‌నౌ లో ముందు నుంచే చాలా స్క్రిప్ట్స్ ఉంటాయి. మీరు వాటిలో ఒకటి ఎడిట్ చేసి ఉంటే, అప్‌గ్రేడ్ మీ కాపీ ని అలాగే వదిలేస్తుంది. అంటే ఆ స్క్రిప్ట్ కి సర్వీస్‌నౌ పంపే కొత్త ఫిక్సెస్ మీకు రావు. ఎవరో ఒకరు మీ కాపీ ని సర్వీస్‌నౌ కొత్త కాపీ తో చేత్తో కంపేర్ చేసి, ఏది ఉంచాలో డిసైడ్ చెయ్యాలి.',
    keys: ['edit', 'vadilestundi.', 'fixes', 'compare'],
    same: [['many', 'chala'], ['edited', 'edit'], ['upgrade', 'upgrade'], ['leaves', 'alaage'], ['as it is', 'vadilestundi'], ['fixes', 'fixes'], ['compare', 'evaro'], ['new one', 'kotta copy'], ['hand', 'chetto'], ['decide', 'decide']] },
  { te: 'Kabatti prati upgrade tarvata, prati script inka sariggaa pani chestondo evaro okaru check cheyyali. Ippudu aidu vandala scripts unna oka company ni imagine cheyyandi. Evaro okaru aa scripts annitini test chesi, break ayinavi fix cheyyali. Ee pani antha cheyyadaniki weeks pattochu.',
    say: 'కాబట్టి ప్రతి అప్‌గ్రేడ్ తర్వాత, ప్రతి స్క్రిప్ట్ ఇంకా సరిగ్గా పని చేస్తోందో ఎవరో ఒకరు చెక్ చెయ్యాలి. ఇప్పుడు ఐదు వందల స్క్రిప్ట్స్ ఉన్న ఒక కంపెనీ ని ఇమాజిన్ చెయ్యండి. ఎవరో ఒకరు ఆ స్క్రిప్ట్స్ అన్నిటినీ టెస్ట్ చేసి, బ్రేక్ అయినవి ఫిక్స్ చెయ్యాలి. ఈ పని అంతా చెయ్యడానికి వీక్స్ పట్టొచ్చు.',
    show: [['aidu vandala', '500']],
    keys: ['prati', '500', 'weeks'],
    same: [['check', 'prati script'], ['500', 'aidu vandala'], ['broke', 'break ayinavi'], ['weeks', 'weeks']] },
  { te: 'Configuration ante code raayakunda, ServiceNow lo already unna tools tho ServiceNow pani chese teeru maarchadam. Idi chala safe. Aa tools ni ServiceNow ne build chesi test chesindi, kabatti avi kotta version lo kuda pani chestayi. Takkuva code tho leka asalu code lekunda build chesina rules ni debug cheyyadam, ante tappulu vetiki fix cheyyadam, upgrade cheyyadam easy ani ServiceNow docs lone undi.',
    say: 'కాన్ఫిగరేషన్ అంటే కోడ్ రాయకుండా, సర్వీస్‌నౌ లో ఆల్రెడీ ఉన్న టూల్స్ తో సర్వీస్‌నౌ పని చేసే తీరు మార్చడం. ఇది చాలా సేఫ్. ఆ టూల్స్ ని సర్వీస్‌నౌ నే బిల్డ్ చేసి టెస్ట్ చేసింది, కాబట్టి అవి కొత్త వెర్షన్ లో కూడా పని చేస్తాయి. తక్కువ కోడ్ తో లేక అసలు కోడ్ లేకుండా బిల్డ్ చేసిన రూల్స్ ని డీబగ్ చెయ్యడం, అంటే తప్పులు వెతికి ఫిక్స్ చెయ్యడం, అప్‌గ్రేడ్ చెయ్యడం ఈజీ అని సర్వీస్‌నౌ డాక్స్ లోనే ఉంది.',
    keys: ['safe.', 'test', 'debug'],
    same: [['configuration', 'configuration'], ['works', 'pani chese'], ['tools', 'tools'], ['safer', 'safe'], ['tested', 'test'], ['keep', 'pani chestayi'], ['debug', 'debug'], ['find', 'vetiki'], ['upgrade', 'upgrade']] },
  { te: 'Scripts ki inka rendu problems unnayi. Modatidi, scripts peddavi avtayi: oka chinna script padi scripts avtundi, tarvata vanda avtayi. Rendodi, aa scripts asalu avasaram undakapovochu. ServiceNow kotta features add chestune untundi, kabatti konni yella kritam script kaavalsina pani ivvala oka ready-made setting avvochu.',
    say: 'స్క్రిప్ట్స్ కి ఇంకా రెండు ప్రాబ్లమ్స్ ఉన్నాయి. మొదటిది, స్క్రిప్ట్స్ పెద్దవి అవుతాయి: ఒక చిన్న స్క్రిప్ట్ పది స్క్రిప్ట్స్ అవుతుంది, తర్వాత వంద అవుతాయి. రెండోది, ఆ స్క్రిప్ట్స్ అసలు అవసరం ఉండకపోవచ్చు. సర్వీస్‌నౌ కొత్త ఫీచర్స్ యాడ్ చేస్తూనే ఉంటుంది, కాబట్టి కొన్ని ఏళ్ళ క్రితం స్క్రిప్ట్ కావాల్సిన పని ఇవ్వాళ ఒక రెడీమేడ్ సెట్టింగ్ అవ్వొచ్చు.',
    keys: ['peddavi', 'padi', 'vanda', 'avasaram', 'setting'],
    same: [['big', 'peddavi'], ['ten', 'padi'], ['hundred', 'vanda'], ['may not', 'undakapovochu'], ['ready-made setting', 'ready-made setting'], ['today', 'avvochu']] },
  { te: 'Anduke ServiceNow moodu steps follow avvamani cheptundi. Modata no code, ante ServiceNow lo already unna configuration tools vaadandi. Tarvata low code vaadandi. Ippudu Workflow Studio lo unna Flow Designer laanti tools lo, boxes ni drag chesi connect chestaru. Chivaraga, modati rendu cheyyalekapote matrame code raayandi.',
    say: 'అందుకే సర్వీస్‌నౌ మూడు స్టెప్స్ ఫాలో అవ్వమని చెప్తుంది. మొదట నో కోడ్, అంటే సర్వీస్‌నౌ లో ఆల్రెడీ ఉన్న కాన్ఫిగరేషన్ టూల్స్ వాడండి. తర్వాత లో కోడ్ వాడండి. ఇప్పుడు వర్క్‌ఫ్లో స్టూడియో లో ఉన్న ఫ్లో డిజైనర్ లాంటి టూల్స్ లో, బాక్సెస్ ని డ్రాగ్ చేసి కనెక్ట్ చేస్తారు. చివరగా, మొదటి రెండు చెయ్యలేకపోతే మాత్రమే కోడ్ రాయండి.',
    keys: ['Modata', 'Tarvata', 'Chivaraga'],
    same: [['first', 'modata'], ['configuration', 'configuration'], ['next', 'tarvata'], ['drag', 'drag'], ['connect', 'connect'], ['last', 'chivaraga'], ['job', 'cheyyalekapote']] },
  { te: 'Idigo no code way. Incident ante edo break ayindi ani cheppe oka ticket. Prati incident ki fields untayi, Category laaga. Condition Builder ante oka configuration tool, andulo oka field, oka check, oka value select chestaru. Category, is, Hardware. Tarvata Assignment group ni Hardware ki set cheyyandi. Asalu code ledu.',
    say: 'ఇదిగో నో కోడ్ వే. ఇన్సిడెంట్ అంటే ఏదో బ్రేక్ అయింది అని చెప్పే ఒక టికెట్. ప్రతి ఇన్సిడెంట్ కి ఫీల్డ్స్ ఉంటాయి, కేటగిరీ లాగా. కండిషన్ బిల్డర్ అంటే ఒక కాన్ఫిగరేషన్ టూల్, అందులో ఒక ఫీల్డ్, ఒక చెక్, ఒక వాల్యూ సెలెక్ట్ చేస్తారు. కేటగిరీ, ఇస్, హార్డ్‌వేర్. తర్వాత అసైన్‌మెంట్ గ్రూప్ ని హార్డ్‌వేర్ కి సెట్ చెయ్యండి. అసలు కోడ్ లేదు.',
    keys: ['Incident', 'fields', 'Condition', 'Builder', 'Hardware.'],
    same: [['way', 'way'], ['incident', 'incident'], ['fields', 'fields'], ['category', 'category'], ['condition', 'condition'], ['is#4', 'ante#2'], ['field', 'field'], ['check', 'check'], ['value', 'value'], ['category#2', 'category#2'], ['hardware', 'hardware'], ['assignment', 'assignment'], ['hardware#2', 'hardware#2'], ['no code', 'asalu code']] },
  { te: 'Ippudu mee turn. Prati kotta Hardware incident Hardware team ki vellela cheyyandi. Modata condition build chesi, tarvata actions lo Assignment group set cheyyandi.',
    say: 'ఇప్పుడు మీ టర్న్. ప్రతి కొత్త హార్డ్‌వేర్ ఇన్సిడెంట్ హార్డ్‌వేర్ టీమ్ కి వెళ్ళేలా చెయ్యండి. మొదట కండిషన్ బిల్డ్ చేసి, తర్వాత యాక్షన్స్ లో అసైన్‌మెంట్ గ్రూప్ సెట్ చెయ్యండి.',
    keys: ['turn.', 'condition', 'actions'],
    same: [] },
];
