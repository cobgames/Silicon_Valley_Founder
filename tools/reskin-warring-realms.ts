import fs from 'node:fs';

type Json = any;

const readJson = (path: string): Json => JSON.parse(fs.readFileSync(path, 'utf8'));
const writeJson = (path: string, value: Json) =>
  fs.writeFileSync(path, JSON.stringify(value, null, 2));

const bundlePath = 'content/pgc/warring-realms/bundles/v1/bundle.json';

const tagMap: Record<string, string> = {
  newbie: 'minor_noble',
  tech_genius: 'court_scribe',
  introvert: 'silent_ink',
  rich_kid_buff: 'great_house',
  arrogant: 'spoiled_heir',
  clout_chaser: 'fame_hungry',
  internet_celebrity: 'bard_fame',
  scammer_vibes: 'broker',
  fraud_expert: 'blackmail_master',
  musk_follower: 'alchemy_fanatic',
  boomer_energy: 'old_guard',
  lizard_disguise: 'spymaster',
  time_traveler: 'exiled_heir',
  is_cat: 'foreign_envoy',

  layoff_mode: 'disgraced',
  fired_core_dev: 'banished',

  crypto_bro: 'mint_scheme',
  rug_pull_risk: 'unstable_pact',
  issued_token: 'minted_coin',

  hacked_trojan: 'planted_spy',

  office_crush: 'secret_affair',
  toxic_love: 'court_scandal',

  bio_mod_started: 'forbidden_rite',
  bio_hive_mind: 'hive_cult',

  pivot_toilet: 'salt_iron_reform',
  toilet_monopoly: 'salt_baron',

  cult_start: 'heresy_seed',
  cult_established: 'shadow_cult',

  island_bought: 'island_fief',
  sovereign_state: 'declared_kingdom',

  nano_bots: 'alchemy_weapon',
  ice_age_coming: 'winter_rumors',

  musk_noticed: 'king_noticed',
  musk_friend: 'king_favor',
  musk_bestie: 'king_chosen',
  savior_of_mars: 'realm_savior',

  ai_research: 'secret_archive',
  ai_optimized: 'prophecy_decoded',
  ai_conscious: 'prophecy_awakens',
  ai_slave: 'oath_chain',

  fraud_started: 'conspiracy_seed',
  fraud_deep: 'conspiracy_deep',
  bribed_shorts: 'bribed_knights',
  ready_to_run: 'flee_ready',
};

const mapTags = (tags?: string[]) => {
  if (!tags) return tags;
  const out = tags.map((t) => tagMap[t] ?? t);
  return Array.from(new Set(out));
};

const styleify = (s: string) => {
  const t = s.trim();
  if (!t) return t;
  // Add a light “爽文” punch, but avoid overdoing it.
  if (/[。！？]$/.test(t)) return t;
  return `${t}。`;
};

const pick = <T>(arr: T[], n: number) => arr[n % arr.length];

const rewriteCard = (card: Json) => {
  const baseId = String(card.id ?? '').replace(/^wr_/, '');
  const n = Number(baseId.match(/_(\d+)(?:_|$)/)?.[1] ?? 0);

  const set = (
    category: string,
    text: string,
    leftText: string,
    rightText: string,
    prompt: string,
  ) => {
    card.category = category;
    card.text = styleify(text);
    if (card.left) card.left.text = leftText;
    if (card.right) card.right.text = rightText;
    card.image_prompt = prompt;
  };

  if (baseId.startsWith('role_')) {
    set(
      'court',
      pick(
        [
          '你踏入王城，众目睽睽。有人在笑，有人在等你出丑。',
          '宫门合上，阴影也跟着合上。你知道，从现在起每句话都有价码。',
          '你抬眼看向王座——那不是椅子，是一把要命的刀。',
        ],
        n,
      ),
      pick(['低调入局', '先看清局势', '不动声色'], n),
      pick(['高调亮相', '先立威', '直接开战'], n),
      'feudal court hall, nobles watching, cinematic lighting, high detail, dramatic',
    );
    return;
  }

  if (baseId.startsWith('arc_layoff_')) {
    set(
      'court',
      pick(
        [
          '你被人当众弹劾。证据很脏，但够用。',
          '你的封地被削，众人都在等你跪下。',
          '有人递来一纸贬令：你要么认命，要么反杀。',
        ],
        n,
      ),
      pick(['忍一手，先苟住', '装傻退场', '暂避锋芒'], n),
      pick(['反手翻盘', '当场对线', '掀桌开打'], n),
      'royal decree, torn parchment, wax seal, tense court intrigue, dramatic',
    );
    return;
  }

  if (baseId.startsWith('arc_crypto_')) {
    set(
      'guild',
      pick(
        [
          '商会提议“新铸币”。听起来是改革，其实是收割。',
          '盐铁专卖的账本递到你面前：签字就是权力，不签就是敌人。',
          '你握住铸币权，诸侯的脸色瞬间变了。',
        ],
        n,
      ),
      pick(['按规矩来', '稳扎稳打', '先谈条件'], n),
      pick(['强行推行', '先割一波', '直接立法'], n),
      'medieval mint, coins, ledger books, merchants, candlelight, high detail',
    );
    return;
  }

  if (baseId.startsWith('arc_hack_')) {
    set(
      'spy',
      pick(
        [
          '密探来报：有人在你身边埋了“钉子”。',
          '一名刺客落网。他只说一句话：你被盯上了。',
          '你抓到线人，却发现背后是更大的手。',
        ],
        n,
      ),
      pick(['暗中换人', '先放长线', '假装不知'], n),
      pick(['立刻清洗', '把人当众处决', '直接拔刀'], n),
      'spymaster, shadowy alley, masked figures, raven, intrigue, cinematic',
    );
    return;
  }

  if (baseId.startsWith('arc_love_')) {
    set(
      'romance',
      pick(
        [
          '联姻邀请送到你手上：一纸婚书，换半壁江山。',
          '你的“私会”被人拿住把柄——是情债，也是筹码。',
          '她（他）笑得很温柔，眼里却写着交易。',
        ],
        n,
      ),
      pick(['拒绝联姻', '把感情收回鞘里', '不欠人情'], n),
      pick(['接受联姻', '借势上位', '把局做大'], n),
      'royal banquet, secret letter, candlelit romance, noble attire, dramatic',
    );
    return;
  }

  if (baseId.startsWith('arc_bio_')) {
    set(
      'church',
      pick(
        [
          '禁术卷轴出现：它能救你，也能毁你。',
          '教会审判的火堆点燃：你要做圣徒，还是做异端之王？',
          '你召来“术士”，他说：只要你敢，我就敢。',
        ],
        n,
      ),
      pick(['压下禁术', '走正道', '先稳住'], n),
      pick(['启用禁术', '赌命换胜', '一发入魂'], n),
      'forbidden ritual, arcane symbols, cathedral shadows, firelight, high detail',
    );
    return;
  }

  if (baseId.startsWith('arc_pivot_')) {
    set(
      'reform',
      pick(
        [
          '你决定推新政：税制、军制、爵位，一刀切。',
          '旧贵族骂你疯，百姓却开始喊你名字。',
          '改革一旦开始，就只有两种结局：成功，或死。',
        ],
        n,
      ),
      pick(['慢慢推进', '先安抚', '留退路'], n),
      pick(['强推到底', '不服就镇压', '一口气清场'], n),
      'reform proclamation, crowd, banners, city square, cinematic, high detail',
    );
    return;
  }

  if (baseId.startsWith('arc_guru_')) {
    set(
      'church',
      pick(
        [
          '有人自称“先知”，说你天命所归。',
          '新教派扩散得比瘟疫还快。你要借它上位吗？',
          '“神谕”在城里传播：你是救世主，还是骗子？',
        ],
        n,
      ),
      pick(['保持距离', '先观望', '别把命交给神'], n),
      pick(['借势收编', '让教派为你所用', '直接封圣'], n),
      'prophet speaking, crowd, cathedral, incense smoke, dramatic lighting',
    );
    return;
  }

  if (baseId.startsWith('arc_sov_')) {
    set(
      'war',
      pick(
        [
          '你拿下一座城。有人劝你就此称王。',
          '你发现：离开王城，权力反而更干净。',
          '你握住边境军权——这不是封地，是根基。',
        ],
        n,
      ),
      pick(['继续效忠', '先稳住名分', '别急着称王'], n),
      pick(['宣布独立', '立旗称王', '直接登基'], n),
      'medieval fortress, banner raising, army, wind, epic cinematic',
    );
    return;
  }

  if (baseId.startsWith('arc_clim_')) {
    set(
      'war',
      pick(
        [
          '北境传来寒潮：粮仓要空了。',
          '民变像雪一样压下来。你要救人，还是保王座？',
          '冬天不是天气，是一场清算。',
        ],
        n,
      ),
      pick(['赈灾安民', '先稳住民心', '分粮'], n),
      pick(['铁腕镇压', '保王座', '先杀鸡儆猴'], n),
      'winter famine, snowstorm, desperate crowd, torches, cinematic',
    );
    return;
  }

  if (baseId.startsWith('story_musk_')) {
    set(
      'fate',
      pick(
        [
          '一个怪人闯入朝堂，说他能造出“天火”。',
          '炼金师递来蓝图：上面的每一笔都像在挑战神。',
          '你得到王的注视。下一步，要么封侯，要么入土。',
        ],
        n,
      ),
      pick(['谨慎合作', '先试验', '别把命赌完'], n),
      pick(['全力押注', '直接冲', '把世界点燃'], n),
      'eccentric alchemist inventor, royal court, blueprint, dramatic, high detail',
    );
    return;
  }

  if (baseId.startsWith('story_ai_')) {
    set(
      'fate',
      pick(
        [
          '密库里有一套“预言算法”。谁掌握它，谁掌握未来。',
          '你读懂预言，却发现预言也在读你。',
          '真相浮出水面：所谓“天命”，只是更大的局。',
        ],
        n,
      ),
      pick(['把预言锁起来', '保命为先', '别惹天'], n),
      pick(['公开预言', '掌控舆论', '直接封神'], n),
      'secret archive, ancient prophecy, glowing runes, candles, cinematic',
    );
    return;
  }

  if (baseId.startsWith('story_fraud_')) {
    set(
      'spy',
      pick(
        [
          '你捏住把柄，朝堂像棋盘一样安静。',
          '阴谋越织越大，连你自己都快分不清真假。',
          '你只要一句话，就能让一个家族覆灭。',
        ],
        n,
      ),
      pick(['收手保命', '见好就收', '别玩太大'], n),
      pick(['继续加码', '一把梭哈', '让他们跪下'], n),
      'blackmail letters, shadow council, candlelight, intense intrigue, high detail',
    );
    return;
  }

  // fallback: just re-style & re-prompt
  card.text = styleify(String(card.text ?? ''));
  card.category = card.category || 'court';
  card.image_prompt = card.image_prompt || 'medieval court intrigue, cinematic, high detail';
};

const endingMap: Record<
  string,
  { title: string; text: string; type?: string; image_prompt?: string }
> = {
  end_unicorn_king: {
    title: '真王加冕 / True Crown',
    text: '你把四股力量捏成一根绳：金库、民心、盟友、声望。王座不再试图杀你——它开始服从你。',
    type: 'LEGENDARY_END',
    image_prompt:
      'coronation in feudal court, crown placed, banners, triumphant, cinematic, high detail',
  },
  end_vaporware_scandal: {
    title: '假诏翻车 / Forged Decree',
    text: '你靠传闻登上高台，却被一纸真证据当众打落。台下掌声雷动——给的是你的落魄。',
    type: 'BAD_END',
    image_prompt: 'public trial in royal court, torn decree, crowd jeering, dramatic lighting',
  },
  end_zombie_company: {
    title: '空壳王朝 / Hollow Dynasty',
    text: '你一直没输，也一直没赢。百年后史官写下：他把王朝拖成了一具会呼吸的尸体。',
    type: 'NORMAL_END',
    image_prompt: 'abandoned throne room, dusty banners, dim light, melancholy, cinematic',
  },
  end_ngo_pivot: {
    title: '仁义立国 / Mercy Banner',
    text: '你用钱换来军队，用军队换来秩序，又用秩序换回民心。天下不一定爱你，但天下离不开你。',
    type: 'GOOD_END',
    image_prompt:
      'relief distribution in medieval city, grateful crowd, leader on horse, warm light',
  },
  end_corporate_slave: {
    title: '金丝囚笼 / Gilded Cage',
    text: '你拥有一切资源，却没有一口自由的空气。你坐在高位，像坐在牢里。',
    type: 'BAD_END',
    image_prompt: 'noble in gilded room behind iron bars motif, lonely, dramatic',
  },
  end_cult_internal: {
    title: '内斗称王 / Faction Grinder',
    text: '你把盟友当工具，工具也把你当猎物。你赢下了所有内斗——也输掉了所有信任。',
    type: 'WEIRD_END',
    image_prompt:
      'faction leaders arguing around table, daggers under sleeves, candlelight, intense',
  },
  end_burn_rate: {
    title: '烽火烧尽 / Burned by War',
    text: '你把声望当燃料，把金库当柴火。火确实烧起来了——也把你烧成灰。',
    type: 'BAD_END',
    image_prompt: 'burning city at night, leader silhouette, ash and embers, cinematic',
  },
  end_money_min: {
    title: '破产流亡 / Penniless Exile',
    text: '金库见底，盟友散去。你披着斗篷离开王城，身后是笑声与追兵。',
    image_prompt: 'exiled noble walking away from castle, rain, cloak, cinematic',
  },
  end_money_max: {
    title: '金库之王 / Treasury King',
    text: '你掌控了税与盐。诸侯敬你，百姓恨你——但所有人都离不开你。',
    type: 'GOOD_END',
    image_prompt: 'vault of gold, royal seal, merchants kneeling, dramatic',
  },
  end_sanity_min: {
    title: '疯王 / Mad Sovereign',
    text: '你赢了局，却输了自己。你开始怀疑每个人，直到最后只剩下空王座。',
    image_prompt: 'lonely throne, shattered mirror, candlelight, psychological',
  },
  end_sanity_max: {
    title: '仁政千秋 / Beloved Ruler',
    text: '你用耐心与克制换来了稳定。民心如铁，王座也终于像一把椅子。',
    type: 'GOOD_END',
    image_prompt: 'cheering crowd, peaceful kingdom, sunlight, cinematic',
  },
  end_team_min: {
    title: '众叛亲离 / Alone at the Top',
    text: '你把所有人都当筹码。最后筹码用完了，刀也对准了你。',
    image_prompt: 'assassination in corridor, shadows, betrayal, cinematic',
  },
  end_team_max: {
    title: '万众归心 / United Banners',
    text: '你把派系捏成一只拳头。旗帜同向，刀锋同向，王座自然归你。',
    type: 'GOOD_END',
    image_prompt: 'united army banners, coronation, epic',
  },
  end_hype_min: {
    title: '臭名昭著 / Infamous',
    text: '传闻把你撕碎。你做什么都是错的，连胜利都像罪证。',
    image_prompt: 'angry mob, burning posters, dark street, cinematic',
  },
  end_hype_max: {
    title: '天命所归 / Mandate of Heaven',
    text: '你把传闻变成历史，把历史变成神话。你一句话，天下便信。',
    type: 'GOOD_END',
    image_prompt: 'coronation, light beams, crowd chanting, cinematic',
  },
  end_mars: {
    title: '登天远征 / Sky Voyage',
    text: '你不争王位，直接争天。世人争一座城，你争一片天穹。',
    type: 'LEGENDARY_END',
    image_prompt: 'fantasy skyship launch from castle cliff, sparks, night sky, epic',
  },
  end_ai_rebellion: {
    title: '预言反噬 / Oracle Revolt',
    text: '你掌控预言，预言也掌控你。那一刻你才明白：所谓天命，只是更大的棋手。',
    type: 'SCIFI_END',
    image_prompt: 'ancient prophecy machine awakening, glowing runes, shockwave, cinematic',
  },
  end_run_away: {
    title: '连夜出逃 / Midnight Escape',
    text: '你把所有人都骗到最后一刻，然后带着战利品消失在黎明之前。活着，就是最大的胜利。',
    type: 'LEGENDARY_END',
    image_prompt: 'horse carriage fleeing at dawn, city gates, cloak, suspenseful, cinematic',
  },
  end_sell_out: {
    title: '卖国封侯 / Sold the Realm',
    text: '你把王朝当货物，把忠诚当筹码。你确实赢了——赢得一座牢固的金笼。',
    type: 'NORMAL_END',
    image_prompt: 'signing treaty with foreign power, lavish room, uneasy smiles, dramatic',
  },
  end_rug_pull: {
    title: '一夜卷款 / One-Night Scam',
    text: '你铸新币、立新法、拉满热度。等众人醒来，账本只剩下一句：人没了。',
    type: 'BAD_END',
    image_prompt: 'empty treasury, scattered coins, shocked crowd, dark comedy, cinematic',
  },
  end_office_romance: {
    title: '联姻翻车 / Wedding Trap',
    text: '你以为联姻是捷径，没想到是陷阱。你赢了婚礼，输掉王座。',
    type: 'BAD_END',
    image_prompt: 'wedding banquet turning into ambush, daggers, shocked faces, cinematic',
  },
  end_digital_ghost: {
    title: '禁术化身 / Forbidden Wraith',
    text: '你用禁术把自己变成传说。传说不需要睡觉——也不需要人性。',
    type: 'SCIFI_END',
    image_prompt: 'spectral ruler made of runes, cathedral shadows, eerie glow, cinematic',
  },
  end_toilet_king: {
    title: '盐铁之王 / Salt Baron',
    text: '你掌控盐铁，掌控每个人的日常与战争。贵族喊你卑鄙，百姓喊你爸爸。',
    type: 'WEIRD_END',
    image_prompt: 'salt mines, iron shipments, smug ruler on throne, satirical, cinematic',
  },
  end_cult_leader: {
    title: '封圣称王 / Saint-King',
    text: '你把信仰变成军队，把军队变成王座。别人跪的是神，实际上跪的是你。',
    type: 'WEIRD_END',
    image_prompt: 'leader crowned with halo motif, cathedral crowd kneeling, incense, dramatic',
  },
  end_island_king: {
    title: '孤岛建国 / Island Kingdom',
    text: '你不想争天下，你想拥有天下看不见的地方。你在海上立国，笑看诸侯互咬。',
    type: 'LEGENDARY_END',
    image_prompt: 'island fortress, flags, sea mist, triumphant solitude, cinematic',
  },
  end_ice_age: {
    title: '长冬降临 / Long Winter',
    text: '你赢了所有人，却输给了冬天。雪埋住王城，也埋住你的名字。',
    type: 'SCIFI_END',
    image_prompt: 'frozen castle under blizzard, torchlights, bleak epic, cinematic',
  },
  end_lizard_reveal: {
    title: '影子之手 / The Hidden Hand',
    text: '所有线索指向一个名字——你。你才是那只在幕后的手，王座只是你的面具。',
    type: 'WEIRD_END',
    image_prompt: 'masked spymaster revealing true face, shadowy throne room, raven, cinematic',
  },
  end_time_collapse: {
    title: '时局崩塌 / Collapse',
    text: '你改写了太多局势，局势反过来改写你。棋盘碎了，所有人一起掉进深渊。',
    type: 'BAD_END',
    image_prompt: 'shattered chessboard in midair, time裂纹, dramatic surreal, cinematic',
  },
  end_cat_world: {
    title: '异邦执政 / Foreign Regency',
    text: '你带着异邦的盟约入主王城。你说这是和平——他们说这是统治。',
    type: 'LEGENDARY_END',
    image_prompt: 'foreign regent entering throne room, doves, banners, tense respect, cinematic',
  },
};

const rewriteEnding = (ending: Json) => {
  const baseId = String(ending.id ?? '').replace(/^wr_/, '');
  const m = endingMap[baseId];
  if (!m) {
    // generic feudalize
    ending.title = `${ending.title}`
      .replace(/Startup/gi, 'Dynasty')
      .replace(/Founder/gi, 'Claimant');
    ending.text = `${ending.text}`.replace(/startup/gi, 'dynasty');
    if (!ending.image_prompt)
      ending.image_prompt = 'feudal court, dramatic ending scene, cinematic';
    return;
  }
  ending.title = m.title;
  ending.text = m.text;
  if (m.type) ending.type = m.type;
  ending.image_prompt = m.image_prompt ?? ending.image_prompt;
};

const main = () => {
  const bundle = readJson(bundlePath);

  bundle.ruleset.stat_display = {
    money: { icon: '💰', label: 'TREASURY / 金库' },
    sanity: { icon: '🕯️', label: 'PUBLIC / 民心' },
    team: { icon: '🚩', label: 'BANNERS / 盟友' },
    hype: { icon: '👑', label: 'MANDATE / 正统' },
  };

  for (const r of bundle.roles || []) {
    r.start_tags = mapTags(r.start_tags);
  }

  for (const c of bundle.cards || []) {
    if (c.conditions?.has_tag) c.conditions.has_tag = mapTags(c.conditions.has_tag);
    if (c.left?.add_tag) c.left.add_tag = mapTags(c.left.add_tag);
    if (c.left?.remove_tag) c.left.remove_tag = mapTags(c.left.remove_tag);
    if (c.right?.add_tag) c.right.add_tag = mapTags(c.right.add_tag);
    if (c.right?.remove_tag) c.right.remove_tag = mapTags(c.right.remove_tag);

    rewriteCard(c);
  }

  for (const e of bundle.endings || []) rewriteEnding(e);

  writeJson(bundlePath, bundle);
  console.log('Reskinned:', bundlePath);
};

main();
