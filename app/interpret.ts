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

const reflections = [
  "如果有一件事可以不用再猜，你最想听谁亲口说句什么？",
  "有没有一件事，你光是想起就有点期待，最近却一直没腾出时间去做？",
  "碰到这件事，你最想找谁说说？也许你想听的，正是这个人平时会对你说的那句话。",
  "要是最好的朋友也遇上了这件事，你会舍得让对方一直这么为难吗？",
  "回头看看一路走来的变化。有哪一件当初很在意的事，今天已经没那么能左右你的心情了？",
  "有时候能安心吃一顿饭，睡一个好觉，第二天心里的轻重就会清楚许多。"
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
      notes: trio.map(card => card.text),
      action: reflections[present.key]
    };
  }

  const [topic, label, , opening, reflect, tryIt] = scene;
  const library = libraries[topic];
  const practical = /怎么|怎么办|如何|建议|该做|下一步|准备|主动|方式|要不要|办法|需要做/.test(q);
  const act = practical || (!present.reversed && (present.key === 1 || present.key === 5) && !future.reversed);
  const notes = trio.map(card => {
    const note = library[card.name][+card.reversed];
    // Respect an explicit request for no contact. Read these cards about the
    // visitor, without inventing a mutual interest or suggesting an approach.
    if (label === "告别与距离") return card.text;
    if (label === "亲友与界限" && /恋爱|情话|约会|心动|告白|在一起了吗|喜欢的人|暧昧|吃醋|想你/.test(note)) return card.text;
    if (label === "相遇" && /吵架|分手|纪念日|两个人的事|争执|你们都/.test(note)) return card.text;
    return note;
  });
  return {
    title: label ? `${topic} · ${label}` : topic,
    unknown: false,
    summary: opening,
    extra: connection(trio, topic, label),
    notes,
    action: act ? tryIt : reflect
  };
}
