import { face } from "./meanings";
import { relationship } from "./readings/relationship";
import { choice } from "./readings/choice";
import { career } from "./readings/career";
import { study } from "./readings/study";
import { finance } from "./readings/finance";
import { matchScene } from "./readings/scenes";
import { connection } from "./readings/connections";
import type { CardNotes, Topic } from "./readings/corpus";

export const libraries: Record<Topic, CardNotes> = {
  关系: relationship, 选择: choice, 事业: career, 学业: study, 财务: finance
};

const generalActions = [
  "写下你确定知道的两件事，再写下心里反复猜测的那一件。看看它们之间还缺哪条线索。",
  "选一个今天能试、明天也能停的小动作。试过以后，留意心里是更轻松，还是更犹豫。",
  "把这件事讲给信任的人听，请对方只复述听见的重点。看看哪一句最接近你心里想问的事。",
  "想一想，假如不用顾虑旁人的评价，你最希望给自己留下什么时间和空间？",
  "回想上一次遇到相似的事。要是能回到那个路口，你愿意试一件怎样不同的小事？",
  "给明天留一件确定能做完的小事。完成以后，再回来看看今天最困扰你的地方。"
];

export function interpret(question: string, selected: string, codes: number[]) {
  const q = question.normalize("NFKC").replace(/\s+/g, "");
  const scene = matchScene(q, selected);
  const trio = codes.map(face);
  const [,present, future] = trio;
  if (!scene) {
    return {
      title: "三张牌", unknown: Boolean(q),
      summary: connection(trio, "通用"), extra: "",
      notes: trio.map(card => card.text + "。"),
      action: generalActions[present.key]
    };
  }

  const [topic, label, , opening, reflect, tryIt] = scene;
  const library = libraries[topic];
  const act = !present.reversed && (present.key === 1 || present.key === 2 ||
    (present.key === 5 && !future.reversed) || /怎么做|怎么办|要怎样|如何|下一步|该做/.test(q));
  return {
    title: label ? `${topic} · ${label}` : topic,
    unknown: false,
    summary: opening,
    extra: connection(trio, topic, label),
    notes: trio.map(card => library[card.name][Number(card.reversed)]),
    action: act ? tryIt : reflect
  };
}
