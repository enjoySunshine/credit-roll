// 片尾字幕字段核对：把字幕组表上的每个字段写进 luckynight-als.mp4，再从 common 读回来打印。
// 法务验收只看这里打印的 common，不打开二进制。
// 用法：先构建（yarn build:test 或 yarn test 都会生成 lib/*.js），再运行 `node check-credits.mjs`。
// 任一字段读不回来或与写入不一致时，进程以非零状态退出。
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { parseBuffer, updateBuffer } from './lib/index.js';

const sample = fileURLToPath(new URL('./test/samples/mp4/luckynight-als.mp4', import.meta.url));

const ratingSource = 'subtitle-editor@example.com';

// 字幕组的表：每一格对应一个 common 字段。
const patch = {
  title: '幸运夜',
  artist: '张三',
  album: '幸运夜 原声带',
  albumArtist: '群星',
  composers: ['王五'],
  lyricists: ['李四'],
  comments: [{ text: '片尾字幕组出品' }],
  genres: ['原声', '片尾曲'],
  date: '2026-12-07',
  lyrics: '夜色降临幸运来敲门',
  bpm: 120,
  grouping: '片尾曲',
  copyright: '© 2026 字幕组',
  description: '片尾滚动字幕音轨',
  movement: '第一乐章',
  compilation: true,
  gapless: true,
  artistSort: 'Zhang San',
  albumArtistSort: 'Qun Xing',
  rating: [{ source: ratingSource, rating: 0.8 }],
  track: { no: 2, of: 10 },
  disk: { no: 1, of: 2 }
};

// 表上的每一格：标签、写入值、从 common 读取的方式。
const rows = [
  ['歌名', 'title', common => common.title],
  ['艺人', 'artist', common => common.artist],
  ['专辑', 'album', common => common.album],
  ['专辑艺人', 'albumArtist', common => common.albumArtist],
  ['作曲', 'composers', common => common.composers],
  ['作词', 'lyricists', common => common.lyricists],
  ['评论', 'comments', common => common.comments?.map(entry => entry.text)],
  ['风格', 'genres', common => common.genres],
  ['日期', 'date', common => common.date],
  ['歌词', 'lyrics', common => common.lyrics?.map(entry => entry.text)],
  ['速度', 'bpm', common => common.bpm],
  ['分组', 'grouping', common => common.grouping],
  ['版权', 'copyright', common => common.copyright],
  ['描述', 'description', common => common.description],
  ['乐章', 'movement', common => common.movement],
  ['合辑', 'compilation', common => common.compilation],
  ['无缝播放', 'gapless', common => common.gapless],
  ['艺人排序', 'artistSort', common => common.artistSort],
  ['专辑艺人排序', 'albumArtistSort', common => common.albumArtistSort],
  ['评分来源', 'rating.source', common => common.rating?.[0]?.source],
  ['评分', 'rating.rating', common => common.rating?.[0]?.rating],
  ['曲号', 'track.no', common => common.trackNumber],
  ['曲号总数', 'track.of', common => common.trackTotal],
  ['碟号', 'disk.no', common => common.discNumber],
  ['碟号总数', 'disk.of', common => common.discTotal]
];

const expected = {
  title: '幸运夜',
  artist: '张三',
  album: '幸运夜 原声带',
  albumArtist: '群星',
  composers: ['王五'],
  lyricists: ['李四'],
  comments: ['片尾字幕组出品'],
  genres: ['原声', '片尾曲'],
  date: '2026-12-07',
  lyrics: ['夜色降临幸运来敲门'],
  bpm: 120,
  grouping: '片尾曲',
  copyright: '© 2026 字幕组',
  description: ['片尾滚动字幕音轨'],
  movement: '第一乐章',
  compilation: true,
  gapless: true,
  artistSort: 'Zhang San',
  albumArtistSort: 'Qun Xing',
  'rating.source': ratingSource,
  'rating.rating': 0.8,
  'track.no': 2,
  'track.of': 10,
  'disk.no': 1,
  'disk.of': 2
};

const input = await readFile(sample);
const output = await updateBuffer(input, patch);
const { common } = await parseBuffer(output);

const display = value => (Array.isArray(value) ? value.join('、') : String(value));

console.log(`文件: ${sample}`);
console.log('片尾字幕字段（写入后从 common 读回）:');
let failed = 0;
for (const [label, field, read] of rows) {
  const actual = read(common);
  const want = expected[field];
  const ok = JSON.stringify(actual) === JSON.stringify(want);
  if (!ok) {
    failed++;
  }
  console.log(`  ${ok ? 'OK  ' : '缺失'} ${label.padEnd(6, '　')} ${field.padEnd(16)} = ${display(actual)}`);
}
console.log(`  曲号连写: ${common.trackNumber}/${common.trackTotal}，碟号连写: ${common.discNumber}/${common.discTotal}`);
console.log('\n完整 common:');
console.log(JSON.stringify(common, null, 2));

if (failed > 0) {
  console.error(`\n${failed} 个字段没有从 common 读回写入值，片尾对应列会空。`);
  process.exit(1);
}
console.log('\n全部字段往返一致，可以出片。');
