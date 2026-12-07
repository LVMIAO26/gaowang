<!--
姓名：【吕淼】 | 学号：【24001010930】 |
时间：2026-12-03 | 大模型：DeepSeek-V4.1-Flash
-->

# lv_feiyi 数据库脚本（传统非遗文化课程项目）

说明：本文件按执行顺序记录建库、建表与测试数据（含 INSERT），
仅凭本文件即可在新机器上完整重建 `lv_feiyi` 数据库。
执行方式：`node backend/scripts/lv_init_db.js`（脚本按顺序解析并执行本文件中的 SQL 代码块）。

- 数据库：`lv_feiyi`，字符集 `utf8mb4`，引擎 `InnoDB`
- 表清单：`lv_category`、`lv_heritage`、`lv_master`、`lv_user`、`lv_collect`、`lv_view_log`

## 1. 建库与切换

```sql
CREATE DATABASE IF NOT EXISTS lv_feiyi DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci;
```

```sql
USE lv_feiyi;
```

## 2. 建表

### 2.1 非遗分类表 lv_category

```sql
DROP TABLE IF EXISTS lv_category;
```

```sql
CREATE TABLE lv_category (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '分类主键',
  cate_name VARCHAR(50) NOT NULL COMMENT '分类名称',
  cate_desc VARCHAR(200) NOT NULL DEFAULT '' COMMENT '分类简介',
  create_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  PRIMARY KEY (id),
  UNIQUE KEY uk_cate_name (cate_name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci COMMENT='非遗分类表';
```

### 2.2 非遗项目表 lv_heritage

```sql
DROP TABLE IF EXISTS lv_heritage;
```

```sql
CREATE TABLE lv_heritage (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '项目主键',
  cate_id INT UNSIGNED NOT NULL COMMENT '所属分类 id',
  title VARCHAR(100) NOT NULL COMMENT '项目名称',
  intro VARCHAR(255) NOT NULL DEFAULT '' COMMENT '一句话简介',
  content TEXT COMMENT '科普介绍正文',
  craft_step JSON COMMENT '制作步骤（JSON 数组）',
  cover_img VARCHAR(255) DEFAULT '' COMMENT '封面图路径',
  area VARCHAR(100) DEFAULT '' COMMENT '所属地区',
  level VARCHAR(10) DEFAULT '国家级' COMMENT '保护级别',
  view_count INT UNSIGNED DEFAULT 0 COMMENT '累计浏览量',
  create_time DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  PRIMARY KEY (id),
  KEY idx_cate (cate_id),
  KEY idx_level (level)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci COMMENT='非遗项目表';
```

### 2.3 传承人表 lv_master

```sql
DROP TABLE IF EXISTS lv_master;
```

```sql
CREATE TABLE lv_master (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '传承人主键',
  heritage_id INT UNSIGNED NOT NULL COMMENT '所属非遗项目 id',
  name VARCHAR(50) NOT NULL COMMENT '传承人姓名',
  avatar VARCHAR(255) DEFAULT '' COMMENT '头像路径',
  intro VARCHAR(500) DEFAULT '' COMMENT '人物简介',
  honor VARCHAR(255) DEFAULT '' COMMENT '代表性荣誉',
  create_time DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  PRIMARY KEY (id),
  KEY idx_heritage (heritage_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci COMMENT='传承人表';
```

### 2.4 用户表 lv_user

```sql
DROP TABLE IF EXISTS lv_user;
```

```sql
CREATE TABLE lv_user (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '用户主键',
  username VARCHAR(50) NOT NULL COMMENT '用户名',
  password CHAR(32) NOT NULL COMMENT '密码（MD5 密文）',
  email VARCHAR(100) DEFAULT '' COMMENT '邮箱',
  token VARCHAR(64) DEFAULT NULL COMMENT '登录令牌',
  is_admin TINYINT NOT NULL DEFAULT 0 COMMENT '是否管理员：0 否 1 是',
  create_time DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  PRIMARY KEY (id),
  UNIQUE KEY uk_username (username)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci COMMENT='用户表';
```

### 2.5 收藏表 lv_collect

```sql
DROP TABLE IF EXISTS lv_collect;
```

```sql
CREATE TABLE lv_collect (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '收藏主键',
  user_id INT UNSIGNED NOT NULL COMMENT '用户 id',
  heritage_id INT UNSIGNED NOT NULL COMMENT '非遗项目 id',
  create_time DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '收藏时间',
  PRIMARY KEY (id),
  UNIQUE KEY uk_user_heritage (user_id, heritage_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci COMMENT='用户收藏表';
```

### 2.6 浏览记录表 lv_view_log

```sql
DROP TABLE IF EXISTS lv_view_log;
```

```sql
CREATE TABLE lv_view_log (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '记录主键',
  heritage_id INT UNSIGNED NOT NULL COMMENT '非遗项目 id',
  view_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '浏览时间',
  PRIMARY KEY (id),
  KEY idx_time (view_time)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci COMMENT='浏览记录表（支撑近 7 天浏览量统计）';
```

## 3. 测试数据

### 3.1 lv_category（20 条）

```sql
INSERT INTO lv_category (cate_name, cate_desc) VALUES
('剪纸', '以纸为材、以剪刻成画的民间装饰艺术，多见于岁时节令的窗花与喜花。'),
('刺绣', '以针引线在织物上绣制纹样的传统技艺，苏绣、湘绣、粤绣、蜀绣并称四大名绣。'),
('皮影', '用兽皮雕出人物剪影、借灯光在幕布上演出故事的综合性民间戏剧。'),
('陶瓷', '以黏土制坯、施釉后高温烧成的器物技艺，涵盖拉坯、修坯、绘彩与烧窑。'),
('木版年画', '以木版套色印刷的民间年节画，题材多为门神、吉庆娃娃与戏曲故事。'),
('泥塑', '以黏土手捏塑形、阴干后彩绘的立体造型艺术，多取材民俗人物与戏文。'),
('漆器', '以天然生漆髹涂器物表面的髹饰技艺，工序繁复，耐潮防腐且色泽温润。'),
('竹编', '将毛竹劈丝成篾、编织成器的传统手工技艺，兼具实用功能与造型之美。'),
('织锦', '用彩色丝线提花织造的丝织品技艺，纹样繁复、色泽华美，古代多为贡品。'),
('扎染', '以线缝扎或捆缚布料后浸染、形成自然晕染花纹的传统染色技艺。'),
('风筝', '经扎架、糊面、绘彩并借风力升空的传统游艺品制作技艺。'),
('灯彩', '集扎架、糊纱、绘画与照明于一体的传统节庆灯饰制作技艺。'),
('玉雕', '依玉石天然色泽与纹理因材施艺，运用浮雕、镂雕等技法雕琢成器。'),
('木雕', '在木材上凿刻浮雕、透雕纹样的技艺，多用于建筑装饰与家具器物。'),
('砖雕', '在青砖上雕刻人物、花卉与瑞兽纹样的建筑装饰技艺，常见于门楼照壁。'),
('面塑', '以面粉、糯米粉调色后捏塑人物花鸟的民间造型技艺，又称捏面人。'),
('糖画', '以熔化的糖液在石板上流注成画的街头技艺，可观可食、一气呵成。'),
('古琴', '七弦弹拨乐器及其演奏、斫制与琴学传统，是文人音乐的代表。'),
('戏曲', '融合唱念做打的综合性舞台表演艺术，各剧种声腔与表演程式各具特色。'),
('传统医药', '以中医理论为指导的诊疗、炮制与养生技艺体系，讲究辨证施治。');
```

### 3.2 lv_heritage（20 条）

```sql
INSERT INTO lv_heritage (cate_id, title, intro, content, craft_step, cover_img, area, level, view_count, create_time) VALUES
(1, '蔚县剪纸', '河北蔚县剪纸以阴刻为主、阳刻为辅，刻后点染，风格浓艳，是我国唯一以染色刻纸著称的剪纸流派。',
'蔚县剪纸又称“窗花”，起源于明代，兴盛于清代，流行于河北省张家口市蔚县一带。它与一般剪纸不同，不以剪为主，而是把薄宣纸叠放在蜡板上，用大小刻刀刻出纹样，再以品色点染，故有“三分刻、七分染”之说。刀法讲究阴刻为主、阳刻为辅，线条纤细流畅，色块饱满明快。题材涵盖戏曲人物、花鸟鱼虫、吉祥纹样与民俗生活，其中戏曲脸谱和窗花最具代表性。2006 年，蔚县剪纸被列入第一批国家级非物质文化遗产名录，作品远销海内外，成为当地重要的文化名片。',
'[{"step":1,"title":"选纸","desc":"选用薄而柔韧的宣纸或白纸，按窗花尺寸裁好，润湿后压平备用。"},{"step":2,"title":"刻制","desc":"纸样与纸料叠放于蜡板上，用大小刻刀阴刻为主、阳刻为辅刻出纹样。"},{"step":3,"title":"染色","desc":"以品色兑酒调开，按部位逐层点染，讲究“三分刻、七分染”。"},{"step":4,"title":"装裱","desc":"晾干后揭起分张，裱于纸或装框，用于窗棂张贴与礼品馈赠。"}]',
'./images/lv_cover_01.svg', '河北蔚县', '国家级', 620, DATE_SUB(NOW(), INTERVAL 3 DAY)),
(2, '苏绣', '苏绣发源于苏州一带，以平、齐、细、密、匀、顺、和、光著称，双面绣为其绝技。',
'苏绣是以江苏苏州为中心的刺绣技艺总称，已有两千多年历史。宋代苏州“户户有绣娘”，明清时期形成精细雅洁的独特风格。苏绣针法丰富，有齐针、套针、施针、乱针、打籽等数十种，尤重劈丝，一根丝线可劈成数十份，细如发丝。题材多为花鸟、山水、人物与猫蝶，讲究“平、齐、细、密、匀、顺、和、光”八字诀。双面绣与双面异色绣是苏绣绝技，代表作品有双面绣猫、姑苏繁华图等。如今苏绣广泛应用于服饰、屏风与文创产品，绣娘队伍不断壮大。2006 年，苏绣被列入第一批国家级非物质文化遗产名录。',
'[{"step":1,"title":"设计","desc":"依题材绘制画稿，确定构图、配色与针法，再转印到绣底。"},{"step":2,"title":"上绷","desc":"将底料平整固定在绣绷上，绷面松紧适中，便于走针。"},{"step":3,"title":"劈丝","desc":"把一根丝线劈成多股细丝，按需分色，使绣面过渡自然。"},{"step":4,"title":"刺绣","desc":"运用齐针、套针、乱针等针法分层施绣，最后整烫装裱。"}]',
'./images/lv_cover_02.svg', '江苏苏州', '国家级', 940, DATE_SUB(NOW(), INTERVAL 7 DAY));
```

```sql
INSERT INTO lv_heritage (cate_id, title, intro, content, craft_step, cover_img, area, level, view_count, create_time) VALUES
(3, '华县皮影戏', '华县皮影戏又称碗碗腔皮影，影人以秦川黄牛皮雕成，雕工细腻，五人即可成班演出。',
'华县皮影戏又称“碗碗腔皮影”，流行于陕西渭南华州一带，是中国皮影戏的重要流派。影人选用秦川黄牛皮，经泡皮、刮皮、画稿、雕刻、染色、熨平、缀结等二十余道工序制成，雕工细腻，色彩明快。演出时以竹签操纵影人，配以碗碗腔演唱和月琴、板胡、梆子伴奏，五人即可成班，素有“五人忙”之称。剧目多为《劈山救母》《白蛇传》《金琬钗》等传统故事，唱腔委婉动听。皮影戏班多在庙会、节庆时演出，是乡民喜闻乐见的娱乐方式。2006 年，华县皮影戏被列入第一批国家级非物质文化遗产名录。',
'[{"step":1,"title":"制皮","desc":"选用秦川黄牛皮，经浸泡、刮毛去脂、绷平晾干，得到半透明皮料。"},{"step":2,"title":"画稿","desc":"按角色行当绘制图样，用钢针在皮面上扎出轮廓线。"},{"step":3,"title":"雕刻","desc":"以推皮走刀法镂刻，线条流畅，再以矿物色分层染色熨平。"},{"step":4,"title":"缀结","desc":"将头、身、四肢分件缀接，装上竹签，配幕布与灯源演出。"}]',
'./images/lv_cover_03.svg', '陕西渭南', '国家级', 430, DATE_SUB(NOW(), INTERVAL 27 DAY)),
(4, '景德镇手工制瓷技艺', '景德镇制瓷始于汉唐、兴于宋元，明清设御窑厂，形成七十二道工序的完整体系。',
'景德镇手工制瓷技艺以江西景德镇为中心，始于汉唐，兴于宋元，明清设御窑厂，形成“七十二道工序”的完整体系。以高岭土制坯，经拉坯、修坯、施釉、绘彩、装匣、烧成等环节，窑温约一千三百摄氏度。青花、粉彩、玲珑、颜色釉并称四大名瓷：青花以钴料在坯上绘画后罩釉烧成，粉彩在釉上以玻璃白打底渲染，玲珑瓷镂孔填釉透光如窗，颜色釉则凭窑变呈现万千色泽。如今景德镇仍保留大量手工制瓷作坊与柴窑，老艺人与青年匠人共同延续这套工序。2006 年，该技艺被列入第一批国家级非物质文化遗产名录。',
'[{"step":1,"title":"制坯","desc":"高岭土经淘洗、陈腐、揉练后拉坯成型，再修坯定形。"},{"step":2,"title":"施釉","desc":"依器物需要浸釉、吹釉或刷釉，控制釉层厚薄均匀。"},{"step":3,"title":"绘彩","desc":"青花在坯上以钴料绘制，粉彩在釉上填彩渲染。"},{"step":4,"title":"烧成","desc":"装入匣钵入窑，约一千三百摄氏度高温烧成，出窑检验分级。"}]',
'./images/lv_cover_04.svg', '江西景德镇', '国家级', 880, DATE_SUB(NOW(), INTERVAL 12 DAY)),
(5, '杨柳青木版年画', '天津杨柳青木版年画采用半印半画工艺，先木版套印墨线与底色，再由画师手工彩绘开脸。',
'杨柳青木版年画始于明末崇祯年间，盛于清代，产于天津市西青区杨柳青镇。它采用木版套印与手工彩绘相结合的工艺：先以梨木刻版，一色一版套印墨线与底色，再由画师手工开脸、敷粉、描金，形成“半印半画”的独特面貌。题材有门神、娃娃、仕女、戏曲与民俗生活，构图饱满，色彩明快，富于装饰意味，代表作《连年有余》《五子夺莲》家喻户晓。年画多在腊月张贴于门墙，既是节庆装饰，也寄托着人们对丰收与和睦的期盼。2006 年，杨柳青木版年画被列入第一批国家级非物质文化遗产名录。',
'[{"step":1,"title":"起稿","desc":"画师起稿定图，勾出墨线稿并分色，确定套版数量。"},{"step":2,"title":"刻版","desc":"将画稿反贴梨木板，雕刻墨线版与各分色套版。"},{"step":3,"title":"套印","desc":"按色序逐版套印，先印墨线，再印各色底子，保证套准。"},{"step":4,"title":"彩绘","desc":"画师手工开脸、敷粉、晕染、描金，完成半印半画。"}]',
'./images/lv_cover_05.svg', '天津', '国家级', 510, DATE_SUB(NOW(), INTERVAL 19 DAY));
```

```sql
INSERT INTO lv_heritage (cate_id, title, intro, content, craft_step, cover_img, area, level, view_count, create_time) VALUES
(6, '惠山泥人', '惠山泥人以无锡惠山黑泥为原料，分粗货与细货，代表作大阿福憨态可掬，是江南吉祥符号。',
'惠山泥人产于江苏无锡惠山，始于明代，盛于清代，以当地黑泥为原料。惠山泥质地细腻、可塑性强，作品分粗货与细货：粗货多为玩具耍货，造型简练、彩绘明快；细货以手捏戏文为主，取材昆曲、京剧与民间故事，人物神态传神。制作需经揉泥、打稿、捏塑、镶接、阴干、打底、彩绘等工序，彩绘讲究“搭、点、勾、涂”，用色明快而不失雅致。代表作《大阿福》憨态可掬，是江南民俗中寓意吉祥的经典形象。2006 年，惠山泥人被列入第一批国家级非物质文化遗产名录。',
'[{"step":1,"title":"揉泥","desc":"取惠山黑泥去杂、捶打、陈腐，使泥质细腻均匀便于塑形。"},{"step":2,"title":"捏塑","desc":"按稿捏出头身四肢，镶接成型，细货还需刻画衣纹与神态。"},{"step":3,"title":"阴干","desc":"置于阴凉处缓慢干燥，防止开裂变形，再打磨修整。"},{"step":4,"title":"彩绘","desc":"打白底后依次上色、开相、勾线，完成粗货或细货彩绘。"}]',
'./images/lv_cover_06.svg', '江苏无锡', '国家级', 470, DATE_SUB(NOW(), INTERVAL 5 DAY)),
(7, '扬州漆器髹饰技艺', '扬州漆器以髹漆与镶嵌见长，点螺、雕漆嵌玉、平磨螺钿等工艺精美绝伦，一件常需数月而成。',
'扬州漆器髹饰技艺始于战国，兴于汉唐，明清时期达到鼎盛，以髹漆与镶嵌见长。代表性工艺有雕漆、雕漆嵌玉、平磨螺钿、点螺、百宝嵌等。点螺以夜光螺、云母、贝壳切成薄片，镶嵌成纹，随光变幻、流光溢彩；雕漆则在漆层上剔刻花纹，一件作品常需涂漆数十至上百道，历时数月乃至数年。扬州漆器造型典雅、纹饰精致，还常与书画结合，在漆面上表现山水人物，既是实用器物，也是陈设艺术品。2006 年，扬州漆器髹饰技艺被列入第一批国家级非物质文化遗产名录。',
'[{"step":1,"title":"制胎","desc":"以木胎或脱胎成型，打磨平整后裱布刮灰，反复修整。"},{"step":2,"title":"髹漆","desc":"逐道涂刷天然生漆，每道阴干后打磨，积累所需漆层厚度。"},{"step":3,"title":"装饰","desc":"按设计施以雕漆、点螺、螺钿或百宝嵌等装饰工艺。"},{"step":4,"title":"推光","desc":"细砂打磨后推光揩清，使漆面温润如玉，装配五金成器。"}]',
'./images/lv_cover_07.svg', '江苏扬州', '国家级', 360, DATE_SUB(NOW(), INTERVAL 24 DAY)),
(8, '嵊州竹编', '嵊州竹编将毛竹劈成细如发丝的竹丝，编成篮盘瓶与动物造型，被誉为东方艺术之花。',
'嵊州竹编产于浙江绍兴嵊州，已有两千多年历史。艺人将毛竹劈成细如发丝的竹丝、薄如纸片的竹片，经漂白、染色、编织等工序，制成篮、盘、瓶、罐与动物等器物。技法有十字编、六角编、穿丝编、弹花编、竹丝镶嵌等，作品纹样精细、造型生动，代表作《白尾海雕》《六和塔》曾引起广泛关注。嵊州竹编在明清时期已远销海外，二十世纪多次参加国际博览会并获奖，被誉为“东方艺术之花”。2006 年，嵊州竹编被列入第一批国家级非物质文化遗产名录。',
'[{"step":1,"title":"选竹","desc":"选取三年生毛竹，去青去节，按用途剖成竹条。"},{"step":2,"title":"劈丝","desc":"将竹条层层剖薄、劈成细丝，刮光后漂白或染色。"},{"step":3,"title":"编织","desc":"依图样运用十字编、六角编、穿丝编等技法编出器身。"},{"step":4,"title":"定型","desc":"收口、装框、上漆或涂饰，修整毛刺后成品。"}]',
'./images/lv_cover_08.svg', '浙江嵊州', '国家级', 330, DATE_SUB(NOW(), INTERVAL 15 DAY));
```

```sql
INSERT INTO lv_heritage (cate_id, title, intro, content, craft_step, cover_img, area, level, view_count, create_time) VALUES
(9, '南京云锦织造技艺', '南京云锦以妆花工艺闻名，大花楼木织机由上下两人配合，一天仅织五六厘米，寸锦寸金。',
'南京云锦织造技艺以“妆花”工艺闻名，用大花楼木织机由上下两人配合织造，一天仅能织五至六厘米，故有“寸锦寸金”之说。云锦以金线、银线、孔雀羽等为材料，色彩浓艳、纹样庄重，明清时期为皇家御用贡品，用于龙袍、官服与宫廷陈设。织造需经设计意匠、挑花结本、上机织造等环节，其中挑花结本以绳结记录纹样信息，是云锦独有的技艺核心。2006 年，南京云锦织造技艺被列入第一批国家级非物质文化遗产名录，2009 年入选联合国教科文组织人类非物质文化遗产代表作名录。',
'[{"step":1,"title":"设计","desc":"绘制纹样并制作意匠图，把图案换算成织造坐标。"},{"step":2,"title":"挑花结本","desc":"以丝线打结记录花本信息，作为上机提花的程序依据。"},{"step":3,"title":"上机","desc":"花本上机，装造经线，拽花工与织手上下配合。"},{"step":4,"title":"织造","desc":"按花本提花、抛梭引纬、打纬织造，逐寸成锦。"}]',
'./images/lv_cover_09.svg', '江苏南京', '国家级', 760, DATE_SUB(NOW(), INTERVAL 9 DAY)),
(10, '大理白族扎染技艺', '白族扎染古称绞缬，以针线扎缚白布后以板蓝根等植物染料反复浸染，形成蓝白晕染纹样。',
'大理白族扎染技艺古称“绞缬”，流行于云南大理周城一带。以白布为底，用针线按图样缝扎或用线捆扎，再投入板蓝根等植物染料中反复浸染，拆线后便形成蓝白相间、晕色自然的纹样。图案多为蝴蝶、梅花、鱼鸟、几何纹等，寓意吉祥，其中蝴蝶纹与白族图腾崇拜密切相关。扎染需经设计、扎花、浸泡、染色、拆线、漂洗、晾晒等工序，针脚疏密与浸染次数决定花纹效果。周城被誉为“白族扎染之乡”。2006 年，白族扎染技艺被列入第一批国家级非物质文化遗产名录。',
'[{"step":1,"title":"扎花","desc":"在白布上按图样用针线缝扎或捆缚，扎紧处染液难入而成花。"},{"step":2,"title":"浸泡","desc":"将扎好的布坯浸水润透，便于染料均匀渗透。"},{"step":3,"title":"染色","desc":"放入板蓝根等植物染液中反复浸染、氧化，加深蓝色。"},{"step":4,"title":"拆洗","desc":"拆线展开，漂洗浮色后晾晒，得到蓝白晕染纹样。"}]',
'./images/lv_cover_10.svg', '云南大理', '国家级', 400, DATE_SUB(NOW(), INTERVAL 29 DAY)),
(11, '潍坊风筝制作技艺', '潍坊风筝兴于明代，以扎、糊、绘、放四艺著称，龙头蜈蚣等作品享誉海内外。',
'潍坊风筝制作技艺兴于明代，盛于清代，以山东潍坊为中心，讲究“扎、糊、绘、放”四艺。以竹条扎制骨架，糊上绢或纸，再施以工笔彩绘，题材有龙头蜈蚣、燕子、蝴蝶、人物与吉祥图案。潍坊风筝造型夸张、色彩鲜艳，硬翅风筝起飞平稳，龙头蜈蚣则以数十节腰片串联，放飞时气势壮观。1984 年起潍坊每年举办国际风筝会，吸引世界各地风筝爱好者，潍坊因此获得“世界风筝都”称号。2006 年，潍坊风筝制作技艺被列入第一批国家级非物质文化遗产名录。',
'[{"step":1,"title":"扎架","desc":"选竹劈条、烤弯定型，绑扎成对称骨架，保证左右配重平衡。"},{"step":2,"title":"糊面","desc":"按骨架裁绢或纸，用糨糊平整裱糊，绷紧不皱。"},{"step":3,"title":"绘彩","desc":"以工笔或写意手法彩绘图案，讲究远观醒目、近看精细。"},{"step":4,"title":"试飞","desc":"系提线、调迎角，依风向试飞校正，直至起飞稳定。"}]',
'./images/lv_cover_11.svg', '山东潍坊', '国家级', 590, DATE_SUB(NOW(), INTERVAL 16 DAY));
```

```sql
INSERT INTO lv_heritage (cate_id, title, intro, content, craft_step, cover_img, area, level, view_count, create_time) VALUES
(12, '自贡灯会', '自贡灯会源于唐宋、盛于明清，以形色声光动著称，巨型灯组可高逾十米，被誉为天下第一灯。',
'自贡灯会源于唐宋，盛于明清，是四川自贡地区春节期间的民俗活动。它采用丝架造型、分色裱糊、内透光等工艺，题材涵盖神话传说、历史故事、山水花鸟与时代主题，巨型灯组可高逾十米，讲究“形、色、声、光、动”的综合效果。自贡灯会自 1964 年恢复举办，此后规模不断扩大，并赴海内外多地展出，被誉为“天下第一灯”。灯彩制作需经设计、放样、丝架焊接、裱糊、美术处理、内透光安装与现场组装等环节。2008 年，自贡灯会被列入第二批国家级非物质文化遗产名录。',
'[{"step":1,"title":"设计","desc":"按主题绘制灯组效果图与施工图，确定尺寸、色彩与动态方案。"},{"step":2,"title":"丝架","desc":"按放样图弯制钢丝骨架，焊接成型并做防锈处理。"},{"step":3,"title":"裱糊","desc":"以绸布分色裱糊，接缝平整，必要时做美术喷绘处理。"},{"step":4,"title":"装光","desc":"布设内透光灯源与传动装置，现场组装调试至亮灯效果。"}]',
'./images/lv_cover_12.svg', '四川自贡', '国家级', 680, DATE_SUB(NOW(), INTERVAL 2 DAY)),
(13, '苏州玉雕', '苏州玉雕以小、巧、灵、精著称，讲究因材施艺、俏色巧雕，明清时工巧甲于天下。',
'苏州玉雕以“小、巧、灵、精”著称，讲究因材施艺、俏色巧雕。艺人依玉料的天然色泽、纹理与瑕疵设计题材，运用浮雕、圆雕、镂雕、阴刻等技法，作品多为挂件、把件、山子与器皿。苏州玉雕题材广泛，有仿古纹样、花鸟人物、山水楼阁，讲究章法疏密与刀法利落。明清时期苏州专诸巷玉工云集，有“良玉虽集京师，工巧则推苏郡”之誉。当代苏州玉雕在继承传统的同时吸收绘画与雕塑语言，形成简约雅致的新风貌。2008 年，苏州玉雕被列入第二批国家级非物质文化遗产名录。',
'[{"step":1,"title":"相玉","desc":"观察玉料色泽、纹理与绺裂，确定题材与取料方案。"},{"step":2,"title":"设计","desc":"依料绘图，巧用俏色与瑕疵，画出正侧视图与层次。"},{"step":3,"title":"雕琢","desc":"以铡、錾、冲、磨等工具由粗到细雕出形体与纹饰。"},{"step":4,"title":"抛光","desc":"逐级打磨去痕，抛光上亮，最后配座或穿绳成件。"}]',
'./images/lv_cover_13.svg', '江苏苏州', '国家级', 450, DATE_SUB(NOW(), INTERVAL 22 DAY)),
(14, '东阳木雕', '东阳木雕始于唐、盛于明清，以平面浮雕见长，不施彩绘，故称白木雕，层次丰富构图饱满。',
'东阳木雕产于浙江金华东阳，始于唐，盛于明清，以平面浮雕见长。因不施彩绘、保留木材本色与纹理，又称“白木雕”。技法有浅浮雕、深浮雕、透雕、圆雕、阴刻等，常在一件作品上多层叠雕，层次丰富、构图饱满。东阳木雕多用于建筑装饰、家具、屏风与佛像，题材有历史故事、山水花鸟与吉祥图案，代表作可见于卢宅肃雍堂等古建筑。当代艺人还参与古建筑修缮与大型厅堂装饰，使传统技法在当代建筑中继续延续。2006 年，东阳木雕被列入第一批国家级非物质文化遗产名录。',
'[{"step":1,"title":"选料","desc":"依用途选樟木、椴木等木材，干燥定型后刨平画线。"},{"step":2,"title":"打坯","desc":"凿出大体轮廓与高低层次，确定画面主次关系。"},{"step":3,"title":"修光","desc":"细刻人物衣纹、花叶脉络，修整刀口使线条流畅。"},{"step":4,"title":"打磨","desc":"逐级砂磨、上蜡或髹清漆，保留木色纹理后装配。"}]',
'./images/lv_cover_14.svg', '浙江东阳', '国家级', 420, DATE_SUB(NOW(), INTERVAL 11 DAY)),
(15, '北京砖雕', '北京砖雕以青砖为材，多用于四合院门楼、影壁与墀头，风格端庄大气，与灰砖民居相得益彰。',
'北京砖雕多用于四合院门楼、影壁、墀头与廊心墙，以青砖为材，经选料、磨砖、画样、雕刻、拼接等工序完成。题材有博古、花卉、瑞兽与吉祥文字，构图对称，刀法沉稳，风格端庄大气，与灰砖灰瓦的京城民居相得益彰。北京砖雕讲究“磨砖对缝”，砖面需打磨平整，雕刻深浅得当，既要经得起近观，也要在院落光影中显出层次。2007 年，北京砖雕被列入北京市级非物质文化遗产名录，张彦为代表性传承人，作品见于前门大街等修缮工程。砖雕匠人还需熟悉院落格局，使纹样与建筑尺度相称。',
'[{"step":1,"title":"选砖","desc":"挑选质地细腻、无砂眼的青砖，浸水润透便于雕刻。"},{"step":2,"title":"磨砖","desc":"将砖面打磨平整，按设计尺寸裁切，保证拼缝严密。"},{"step":3,"title":"雕刻","desc":"贴样后以錾子浅刻深雕，处理层次、衣纹与花瓣细节。"},{"step":4,"title":"拼接","desc":"分块雕刻后按图拼装，勾缝固定于门楼或影壁。"}]',
'./images/lv_cover_15.svg', '北京', '市级', 210, DATE_SUB(NOW(), INTERVAL 26 DAY));
```

```sql
INSERT INTO lv_heritage (cate_id, title, intro, content, craft_step, cover_img, area, level, view_count, create_time) VALUES
(16, '天津面塑', '天津面塑以面粉、糯米粉调色捏塑仕女与戏曲人物，造型秀美、设色雅致，可长期保存。',
'天津面塑又称“捏面人”，以面粉、糯米粉为主料，调入蜂蜜、甘油与颜料，经揉面、配色、捏塑、晾干而成。艺人以手指配合拨子、梳子等小工具，塑出仕女、戏曲人物、神话故事与花鸟，造型细腻、色彩雅致。与街头面人不同，天津面塑注重人物比例与神态，衣纹流畅，作品可长期保存。面塑题材多取自民间传说与戏曲人物，既是案头陈设，也是节庆礼品，深受民众喜爱。2013 年，天津面塑被列入天津市级非物质文化遗产名录，王玓为代表性传承人，其作品多次赴海外展出。',
'[{"step":1,"title":"和面","desc":"面粉与糯米粉按比例混合，加蜂蜜、甘油揉匀后蒸熟。"},{"step":2,"title":"配色","desc":"分团揉入各色颜料，反复搓揉至色泽均匀不粘手。"},{"step":3,"title":"捏塑","desc":"先塑头身四肢，再以拨子刻画五官、衣纹与配饰。"},{"step":4,"title":"晾干","desc":"阴干定型，必要时补色上光，装座或装盒保存。"}]',
'./images/lv_cover_16.svg', '天津', '省级', 180, DATE_SUB(NOW(), INTERVAL 8 DAY)),
(17, '成都糖画', '成都糖画俗称倒糖饼儿，以熔糖在石板上流注成画，趁热粘竹签，可观可食、一气呵成。',
'成都糖画俗称“倒糖饼儿”，以红糖、白糖加少许饴糖熬成糖液，用铜勺在光洁石板上流注成线条，趁热粘上竹签，冷却后即成可观赏、可食用的平面画。题材有龙、凤、蝴蝶、花鸟与人物，讲究“一气呵成、线断意连”，糖温与运勺速度决定线条粗细与成败。糖画多在庙会、集市表演，既是民间美术，也是街头游艺。艺人常现场献艺，观者挑选图样，片刻即可成画，颇受孩童欢迎。2008 年，成都糖画被列入四川省省级非物质文化遗产名录，代表性传承人常年赴各地展演。',
'[{"step":1,"title":"熬糖","desc":"白糖与饴糖加水熬至拉丝不粘，控制火候防止返砂焦化。"},{"step":2,"title":"运勺","desc":"铜勺舀糖液在石板上流注，手腕匀速走出轮廓与纹样。"},{"step":3,"title":"粘签","desc":"趁糖未凝时放上竹签，轻压使糖与签粘牢。"},{"step":4,"title":"起画","desc":"待冷却定型，用铲刀轻轻起离石板，即成糖画。"}]',
'./images/lv_cover_17.svg', '四川成都', '省级', 160, DATE_SUB(NOW(), INTERVAL 20 DAY)),
(18, '古琴艺术', '古琴为七弦十三徽的弹拨乐器，音色清微淡远，琴曲与琴学传统延续三千余年。',
'古琴又称七弦琴，有三千多年历史，形制为七弦十三徽，琴身多以桐木、杉木为面，梓木为底。演奏技法有吟、猱、绰、注、抹、挑、勾、剔等，音色清微淡远，讲求“弦外之音”与气韵。琴曲有《流水》《广陵散》《平沙落雁》《潇湘水云》等，琴学文献存世百余种，形成独特的记谱方式减字谱。古琴与中国文人生活密切相关，被视为修身养性的雅器。2003 年，古琴艺术入选联合国教科文组织人类口头和非物质遗产代表作，2006 年被列入第一批国家级非物质文化遗产名录。',
'[{"step":1,"title":"选材","desc":"选用老桐木、杉木为面板，梓木为底板，干燥多年后开料。"},{"step":2,"title":"斫制","desc":"挖槽腹、合琴、镶岳山与龙龈，反复试音调整共鸣。"},{"step":3,"title":"髹漆","desc":"裹布刮灰、逐层髹漆，嵌十三徽，阴干打磨出断纹。"},{"step":4,"title":"上弦","desc":"装雁足、上七弦，调弦定音，试弹校正音色手感。"}]',
'./images/lv_cover_18.svg', '北京', '国家级', 720, DATE_SUB(NOW(), INTERVAL 14 DAY)),
(19, '昆曲', '昆曲起源于元末明初的昆山一带，经魏良辅改良形成水磨腔，被誉为百戏之祖。',
'昆曲起源于元末明初的江苏昆山一带，明中叶经魏良辅等人改良，形成婉转细腻的“水磨腔”，被誉为“百戏之祖”。昆曲表演讲究唱、念、做、打与手、眼、身、法、步，行当分生、旦、净、末、丑，程式严谨，身段优美。代表剧目有《牡丹亭》《长生殿》《桃花扇》《十五贯》等，文辞典雅，曲牌体音乐结构完整。如今昆曲通过进校园、进社区等方式培养年轻观众。2001 年，昆曲入选联合国教科文组织首批人类口头和非物质遗产代表作，2006 年被列入第一批国家级非物质文化遗产名录。',
'[{"step":1,"title":"拍曲","desc":"按工尺谱逐字拍唱，校正字音、腔格与气口。"},{"step":2,"title":"身段","desc":"学习水袖、台步与身段程式，使唱做协调统一。"},{"step":3,"title":"响排","desc":"与笛、鼓等乐队合排，磨合节奏与场次衔接。"},{"step":4,"title":"彩排","desc":"着戏服、上妆面，连排全剧，调整舞台调度与灯光。"}]',
'./images/lv_cover_19.svg', '江苏昆山', '国家级', 810, DATE_SUB(NOW(), INTERVAL 6 DAY)),
(20, '同仁堂中医药文化', '同仁堂创建于清康熙八年，以炮制虽繁必不敢省人工、品味虽贵必不敢减物力为堂训。',
'同仁堂创建于清康熙八年（1669 年），是北京著名的中药老字号，其中医药文化包括药材鉴别、遵古炮制、丸散膏丹制作、处方调剂与医德规范等内容。堂训“炮制虽繁必不敢省人工，品味虽贵必不敢减物力”强调质量与诚信。传统配本与制作技艺独具特色，安宫牛黄丸、同仁牛黄清心丸、乌鸡白凤丸等品种以选料讲究、工艺严谨著称。同仁堂中医药文化还包含师徒传承、前店后厂经营与节令养生习俗。2006 年，同仁堂中医药文化被列入第一批国家级非物质文化遗产名录。',
'[{"step":1,"title":"辨药","desc":"依形色气味鉴别药材真伪优劣，按产地与等级分类入库。"},{"step":2,"title":"炮制","desc":"依法进行炒、炙、煅、蒸、煮等炮制，减毒增效。"},{"step":3,"title":"配料","desc":"按传统配本称量配料，复核品种与剂量，确保分毫不差。"},{"step":4,"title":"制剂","desc":"依剂型制丸、制散或熬膏，检验合格后包装出品。"}]',
'./images/lv_cover_20.svg', '北京', '国家级', 640, DATE_SUB(NOW(), INTERVAL 18 DAY));
```

### 3.3 lv_master（20 条）

```sql
INSERT INTO lv_master (heritage_id, name, avatar, intro, honor) VALUES
(1, '周淑英', './images/lv_avatar_01.svg', '河北蔚县人，蔚县剪纸国家级代表性传承人，擅刻戏曲脸谱与花鸟，刀工精细，染色浓艳饱满。', '中国民间文艺山花奖得主，作品被多家美术馆收藏'),
(2, '姚建萍', './images/lv_avatar_02.svg', '江苏苏州人，苏绣国家级代表性传承人，擅人物肖像与花鸟，针法细腻，融针绣自成一格。', '中国工艺美术大师，作品《父亲》获山花奖'),
(3, '汪天稳', './images/lv_avatar_03.svg', '陕西华州人，华县皮影戏国家级代表性传承人，刻皮影五十余年，刀法洗练，人物造型生动传神。', '中国工艺美术大师，被誉为皮影雕刻第一刀'),
(4, '王锡良', './images/lv_avatar_04.svg', '江西景德镇人，首届中国工艺美术大师，擅粉彩山水人物，画风清雅，笔墨简淡。2023年逝世。', '首届中国工艺美术大师、粉彩名家（2023年逝世）'),
(5, '霍庆有', './images/lv_avatar_05.svg', '天津杨柳青人，杨柳青木版年画国家级代表性传承人，精通刻版、套印与彩绘全部工序。', '中国民间文化杰出传承人，传承《连年有余》等经典版样'),
(6, '喻湘涟', './images/lv_avatar_06.svg', '江苏无锡人，惠山泥人国家级代表性传承人，擅手捏戏文，人物神态生动，设色雅致。2023年逝世。', '中国工艺美术大师，作品多次获国家级奖项'),
(7, '张宇', './images/lv_avatar_07.svg', '江苏扬州人，扬州漆器髹饰技艺国家级代表性传承人，擅红雕漆设计与制作。2022年逝世。', '中国工艺美术大师（2022年逝世）'),
(8, '俞樟根', './images/lv_avatar_08.svg', '浙江嵊州人，嵊州竹编国家级代表性传承人，改进弹花等百余种编织方法，动物竹编形神兼备。', '中国工艺美术大师，代表作《白尾海雕》（已故）'),
(9, '周双喜', './images/lv_avatar_09.svg', '江苏南京人，南京云锦织造技艺国家级代表性传承人，熟稔大花楼织机妆花工艺。', '中国织锦工艺大师，参与复制明代龙袍料'),
(10, '段树坤', './images/lv_avatar_10.svg', '云南大理周城人，白族扎染技艺省级代表性传承人，擅长植物染料配制与复杂针法扎花。', '白族扎染技艺省级代表性传承人，创办璞真白族扎染博物馆'),
(11, '王永训', './images/lv_avatar_11.svg', '山东潍坊人，潍坊风筝制作技艺市级代表性传承人，擅扎龙头蜈蚣与硬翅风筝。', '山东省十大民间艺术大师，作品多次在国际风筝会获奖'),
(12, '胡德芳', './images/lv_avatar_12.svg', '四川自贡人，自贡灯会代表性传承人，精通丝架造型与分色裱糊，主创多组大型灯组。2022年逝世。', '自贡市首批彩灯功勋艺术家（2022年逝世）'),
(13, '蒋喜', './images/lv_avatar_13.svg', '江苏苏州人，苏州玉雕国家级代表性传承人，擅仿古玉与俏色巧雕，刀法利落，器形典雅。', '中国工艺美术大师，作品获天工奖金奖'),
(14, '陆光正', './images/lv_avatar_14.svg', '浙江东阳人，东阳木雕国家级代表性传承人，擅大型多层叠雕，构图宏阔，层次分明。', '中国工艺美术大师，主创人民大会堂浙江厅木雕'),
(15, '张彦', './images/lv_avatar_15.svg', '北京人，北京砖雕市级代表性传承人，恢复传统青砖雕技艺，长期致力于北京砖雕技艺的抢救与传承。', '北京砖雕工艺大师，长期从事传统青砖雕技艺研究与传承'),
(16, '王玓', './images/lv_avatar_16.svg', '天津人，天津面塑代表性传承人，擅捏仕女与戏曲人物，造型秀美，设色清雅。', '中国民间文艺山花奖得主，作品多次赴海外展出'),
(17, '樊均富', './images/lv_avatar_17.svg', '四川成都人，成都糖画传承人，长期在各地庙会展演，勺走龙蛇，善作龙凤花鸟，线条流畅一气呵成。', '成都糖画传承人、成华工匠'),
(18, '吴钊', './images/lv_avatar_18.svg', '北京人，古琴艺术国家级代表性传承人，琴风古朴，兼治琴史与古谱研究。', '中国艺术研究院研究员，著有《绝世清音》'),
(19, '王芳', './images/lv_avatar_19.svg', '江苏昆山人，昆曲国家级代表性传承人，工闺门旦，唱腔婉转，表演细腻含蓄。', '中国戏剧梅花奖二度梅得主'),
(20, '关庆维', './images/lv_avatar_20.svg', '北京人，同仁堂中医药文化国家级代表性传承人，擅中医内科诊疗与丸散膏丹传统技艺。', '首都国医名师，同仁堂名医馆馆长');
```

### 3.4 lv_user（20 条，密码均为 MD5 密文）

```sql
INSERT INTO lv_user (username, password, email, token, is_admin) VALUES
('admin', '0192023a7bbd73250516f069df18b500', 'admin@lv.com', NULL, 1),
('user01', 'e10adc3949ba59abbe56e057f20f883e', 'user01@lv.com', NULL, 0),
('user02', 'e10adc3949ba59abbe56e057f20f883e', 'user02@lv.com', NULL, 0),
('user03', 'e10adc3949ba59abbe56e057f20f883e', 'user03@lv.com', NULL, 0),
('user04', 'e10adc3949ba59abbe56e057f20f883e', 'user04@lv.com', NULL, 0),
('user05', 'e10adc3949ba59abbe56e057f20f883e', 'user05@lv.com', NULL, 0),
('user06', 'e10adc3949ba59abbe56e057f20f883e', 'user06@lv.com', NULL, 0),
('user07', 'e10adc3949ba59abbe56e057f20f883e', 'user07@lv.com', NULL, 0),
('user08', 'e10adc3949ba59abbe56e057f20f883e', 'user08@lv.com', NULL, 0),
('user09', 'e10adc3949ba59abbe56e057f20f883e', 'user09@lv.com', NULL, 0),
('user10', 'e10adc3949ba59abbe56e057f20f883e', 'user10@lv.com', NULL, 0),
('user11', 'e10adc3949ba59abbe56e057f20f883e', 'user11@lv.com', NULL, 0),
('user12', 'e10adc3949ba59abbe56e057f20f883e', 'user12@lv.com', NULL, 0),
('user13', 'e10adc3949ba59abbe56e057f20f883e', 'user13@lv.com', NULL, 0),
('user14', 'e10adc3949ba59abbe56e057f20f883e', 'user14@lv.com', NULL, 0),
('user15', 'e10adc3949ba59abbe56e057f20f883e', 'user15@lv.com', NULL, 0),
('user16', 'e10adc3949ba59abbe56e057f20f883e', 'user16@lv.com', NULL, 0),
('user17', 'e10adc3949ba59abbe56e057f20f883e', 'user17@lv.com', NULL, 0),
('user18', 'e10adc3949ba59abbe56e057f20f883e', 'user18@lv.com', NULL, 0),
('user19', 'e10adc3949ba59abbe56e057f20f883e', 'user19@lv.com', NULL, 0);
```

### 3.5 lv_collect（30 条）

```sql
INSERT INTO lv_collect (user_id, heritage_id, create_time) VALUES
(2, 1, DATE_SUB(NOW(), INTERVAL 3 DAY)),
(2, 9, DATE_SUB(NOW(), INTERVAL 6 DAY)),
(2, 18, DATE_SUB(NOW(), INTERVAL 12 DAY)),
(3, 2, DATE_SUB(NOW(), INTERVAL 1 DAY)),
(3, 3, DATE_SUB(NOW(), INTERVAL 5 DAY)),
(3, 13, DATE_SUB(NOW(), INTERVAL 9 DAY)),
(4, 4, DATE_SUB(NOW(), INTERVAL 2 DAY)),
(4, 5, DATE_SUB(NOW(), INTERVAL 8 DAY)),
(4, 11, DATE_SUB(NOW(), INTERVAL 15 DAY)),
(5, 6, DATE_SUB(NOW(), INTERVAL 4 DAY)),
(5, 7, DATE_SUB(NOW(), INTERVAL 11 DAY)),
(5, 20, DATE_SUB(NOW(), INTERVAL 19 DAY)),
(6, 8, DATE_SUB(NOW(), INTERVAL 7 DAY)),
(6, 9, DATE_SUB(NOW(), INTERVAL 14 DAY)),
(6, 10, DATE_SUB(NOW(), INTERVAL 18 DAY)),
(7, 11, DATE_SUB(NOW(), INTERVAL 2 DAY)),
(7, 12, DATE_SUB(NOW(), INTERVAL 6 DAY)),
(7, 19, DATE_SUB(NOW(), INTERVAL 16 DAY)),
(8, 13, DATE_SUB(NOW(), INTERVAL 3 DAY)),
(8, 14, DATE_SUB(NOW(), INTERVAL 10 DAY)),
(8, 15, DATE_SUB(NOW(), INTERVAL 17 DAY)),
(9, 16, DATE_SUB(NOW(), INTERVAL 5 DAY)),
(9, 17, DATE_SUB(NOW(), INTERVAL 8 DAY)),
(9, 18, DATE_SUB(NOW(), INTERVAL 20 DAY)),
(10, 19, DATE_SUB(NOW(), INTERVAL 4 DAY)),
(10, 20, DATE_SUB(NOW(), INTERVAL 13 DAY)),
(11, 1, DATE_SUB(NOW(), INTERVAL 12 DAY)),
(11, 2, DATE_SUB(NOW(), INTERVAL 9 DAY)),
(12, 3, DATE_SUB(NOW(), INTERVAL 7 DAY)),
(13, 14, DATE_SUB(NOW(), INTERVAL 1 DAY));
```

### 3.6 lv_view_log（40 条，近 7 天每小时分布）

```sql
INSERT INTO lv_view_log (heritage_id, view_time) VALUES
(4, DATE_SUB(NOW(), INTERVAL 2 HOUR)),
(9, DATE_SUB(NOW(), INTERVAL 6 HOUR)),
(2, DATE_SUB(NOW(), INTERVAL 9 HOUR)),
(18, DATE_SUB(NOW(), INTERVAL 13 HOUR)),
(11, DATE_SUB(NOW(), INTERVAL 16 HOUR)),
(1, DATE_SUB(NOW(), INTERVAL 20 HOUR)),
(5, DATE_SUB(NOW(), INTERVAL 24 HOUR)),
(12, DATE_SUB(NOW(), INTERVAL 27 HOUR)),
(19, DATE_SUB(NOW(), INTERVAL 31 HOUR)),
(8, DATE_SUB(NOW(), INTERVAL 35 HOUR)),
(6, DATE_SUB(NOW(), INTERVAL 38 HOUR)),
(3, DATE_SUB(NOW(), INTERVAL 42 HOUR)),
(14, DATE_SUB(NOW(), INTERVAL 45 HOUR)),
(7, DATE_SUB(NOW(), INTERVAL 49 HOUR)),
(20, DATE_SUB(NOW(), INTERVAL 52 HOUR)),
(13, DATE_SUB(NOW(), INTERVAL 56 HOUR)),
(10, DATE_SUB(NOW(), INTERVAL 60 HOUR)),
(15, DATE_SUB(NOW(), INTERVAL 63 HOUR)),
(16, DATE_SUB(NOW(), INTERVAL 67 HOUR)),
(17, DATE_SUB(NOW(), INTERVAL 70 HOUR)),
(2, DATE_SUB(NOW(), INTERVAL 74 HOUR)),
(4, DATE_SUB(NOW(), INTERVAL 78 HOUR)),
(9, DATE_SUB(NOW(), INTERVAL 81 HOUR)),
(1, DATE_SUB(NOW(), INTERVAL 85 HOUR)),
(6, DATE_SUB(NOW(), INTERVAL 88 HOUR)),
(11, DATE_SUB(NOW(), INTERVAL 92 HOUR)),
(18, DATE_SUB(NOW(), INTERVAL 96 HOUR)),
(3, DATE_SUB(NOW(), INTERVAL 99 HOUR)),
(5, DATE_SUB(NOW(), INTERVAL 103 HOUR)),
(7, DATE_SUB(NOW(), INTERVAL 106 HOUR)),
(12, DATE_SUB(NOW(), INTERVAL 110 HOUR)),
(19, DATE_SUB(NOW(), INTERVAL 114 HOUR)),
(8, DATE_SUB(NOW(), INTERVAL 117 HOUR)),
(14, DATE_SUB(NOW(), INTERVAL 121 HOUR)),
(10, DATE_SUB(NOW(), INTERVAL 124 HOUR)),
(13, DATE_SUB(NOW(), INTERVAL 128 HOUR)),
(15, DATE_SUB(NOW(), INTERVAL 132 HOUR)),
(16, DATE_SUB(NOW(), INTERVAL 135 HOUR)),
(17, DATE_SUB(NOW(), INTERVAL 139 HOUR)),
(20, DATE_SUB(NOW(), INTERVAL 143 HOUR));
```

## 4. 重建与校验

- 重建命令：`node backend/scripts/lv_init_db.js`
- 校验命令（示例）：`SELECT COUNT(*) FROM lv_heritage;`
- 预期行数：`lv_category` 20、`lv_heritage` 20、`lv_master` 20、`lv_user` 20、`lv_collect` 30、`lv_view_log` 40
- 2026-12-07 追加：`lv_message` 20 条

## 5. 互动留言（2026-12-07 新增）

### 5.1 互动留言表 lv_message

```sql
DROP TABLE IF EXISTS lv_message;
CREATE TABLE lv_message (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '留言ID',
  user_id INT UNSIGNED DEFAULT NULL COMMENT '用户ID',
  nickname VARCHAR(50) NOT NULL COMMENT '昵称',
  content VARCHAR(500) NOT NULL COMMENT '留言内容',
  create_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '留言时间',
  PRIMARY KEY (id),
  KEY idx_lv_message_time (create_time)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='互动留言表';
```

### 5.2 lv_message（20 条，user01~user19 与 admin 各 1 条，近 30 天）

```sql
INSERT INTO lv_message (user_id, nickname, content, create_time) VALUES
(1, 'admin', '在蔚县老作坊看师傅点染窗花，三分刻七分染，颜色一层层晕开，比照片生动。', DATE_SUB(NOW(), INTERVAL 29 DAY)),
(2, 'user01', '第一次在蔚县看到剪纸染色，层次比照片里丰富得多，刀口细得几乎看不见。', DATE_SUB(NOW(), INTERVAL 28 DAY)),
(3, 'user02', '苏绣双面绣的猫眼睛会随光线变化，凑近看丝线劈得比头发还细。', DATE_SUB(NOW(), INTERVAL 26 DAY)),
(4, 'user03', '在华州看碗碗腔皮影，五人一班，幕布后的竹签一抖，人物就活了起来。', DATE_SUB(NOW(), INTERVAL 25 DAY)),
(5, 'user04', '景德镇拉坯看着简单，上手才知道泥心要稳，稍一用力坯就歪了。', DATE_SUB(NOW(), INTERVAL 23 DAY)),
(6, 'user05', '杨柳青年画半印半画，画师开脸那几笔最见功夫，娃娃的眼睛一下就有神了。', DATE_SUB(NOW(), INTERVAL 22 DAY)),
(7, 'user06', '惠山泥人大阿福握在手里沉甸甸的，彩绘的红色特别喜庆。', DATE_SUB(NOW(), INTERVAL 20 DAY)),
(8, 'user07', '扬州漆器的点螺在灯下会变色，贝壳薄片拼出的山水像有水光。', DATE_SUB(NOW(), INTERVAL 19 DAY)),
(9, 'user08', '嵊州竹编的竹丝细得能穿针，编出的白尾海雕羽毛层次惊人。', DATE_SUB(NOW(), INTERVAL 17 DAY)),
(10, 'user09', '南京云锦一天只织五六厘米，站在大花楼织机下才懂什么叫寸锦寸金。', DATE_SUB(NOW(), INTERVAL 16 DAY)),
(11, 'user10', '周城扎染拆线那一刻最惊喜，板蓝根染出的蓝白晕纹每一块都不一样。', DATE_SUB(NOW(), INTERVAL 14 DAY)),
(12, 'user11', '潍坊风筝会现场看龙头蜈蚣升空，几十节腰片随风摆动，像真的在天上游。', DATE_SUB(NOW(), INTERVAL 13 DAY)),
(13, 'user12', '自贡灯会的巨型灯组走近看全是钢丝骨架和绸布，亮灯后像另一个世界。', DATE_SUB(NOW(), INTERVAL 11 DAY)),
(14, 'user13', '苏州玉雕的俏色巧雕很妙，一块糖色玉料被设计成秋叶上的瓢虫。', DATE_SUB(NOW(), INTERVAL 10 DAY)),
(15, 'user14', '东阳木雕不施彩绘，靠深浅层次表现远近，阳光斜照时画面就活了。', DATE_SUB(NOW(), INTERVAL 8 DAY)),
(16, 'user15', '北京砖雕的磨砖对缝极考究，青砖打磨后拼出的影壁严丝合缝。', DATE_SUB(NOW(), INTERVAL 7 DAY)),
(17, 'user16', '天津面塑的仕女衣袖薄得透光，师傅用拨子一挑就是一道衣纹。', DATE_SUB(NOW(), INTERVAL 5 DAY)),
(18, 'user17', '成都糖画趁热粘竹签，师傅手腕一转，一条龙的鳞片就出来了。', DATE_SUB(NOW(), INTERVAL 4 DAY)),
(19, 'user18', '古琴的吟猱余音很长，琴馆里安静得能听见弦上细微的走手声。', DATE_SUB(NOW(), INTERVAL 2 DAY)),
(20, 'user19', '昆曲水磨腔一个字要转好几个弯，现场听比录音更绵密，气口几乎听不见。', DATE_SUB(NOW(), INTERVAL 1 DAY));
```
