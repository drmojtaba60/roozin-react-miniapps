import { z } from "zod";
import { collection } from "../../shared/storage";
import { people, me, pictures } from "./model";
const comment = z.object({
  id: z.string(),
  parent: z.string().nullable(),
  created: z.int(),
  body: z.string(),
  author: z.string(),
  likes: z.number(),
  mine: z.boolean(),
  edited: z.boolean().optional(),
  liked: z.boolean().optional(),
  deleted: z.boolean().optional(),
});
const schema = z.object({
  id: z.string(),
  author: z.int().min(0).max(me),
  caption: z.string(),
  image: z.string(),
  likes: z.int(),
  liked: z.boolean().optional(),
  saved: z.boolean().optional(),
  comments: comment.array(),
  created: z.number(),
  follow: z.boolean().optional(),
  seen: z.boolean().optional(),
});
export type Post = z.infer<typeof schema>;
export const useViews = collection<Post>("roozin-views", schema);
export const path = import.meta.env.BASE_URL + "views/";
const captions = [
  "چند دقیقه سکوت، دور از شلوغی شهر. #طبیعت",
  "یک لحظه از تابستان که هنوز یادم مانده. #زندگی",
  "رنگ‌های بهار، بدون فیلتر. #گل",
  "هندسهٔ نور و سایه روی سنگ‌های آتن. #معماری",
  "دنیای کوچک مرجان‌ها. #دریا",
  "تماشای پرنده‌ها از کنار تالاب. #طبیعت",
  "وقت نوشتن یک داستان تازه. #نوشتن",
  "یک قاب از سفر. #عکاسی",
  "سبزِ بی‌انتها. #گیاهان",
];
export const examples: Post[] = pictures.map((file, i) => ({
  id: file,
  author: i % me,
  caption: captions[i],
  image: file + ".webp",
  likes: 238 + i * 119,
  created: Date.UTC(2026, 6, 10 - i),
  comments: [
    {
      id: "sample",
      parent: null,
      body: ["چه قاب آرامی!", "رنگ‌ها عالی شدن ✨", "حس این عکس رو دوست دارم."][
        i % 3
      ],
      author: people[(i + 2) % me][0],
      created: Date.UTC(2026, 6, 10 - i, 1),
      mine: false,
      likes: i + 1,
    },
  ],
}));
export const source = (post: Post) =>
  post.author === me ? post.image : path + post.image;
export async function readPhoto(file: File) {
  if (
    !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
    file.size > 10 * 1024 * 1024
  )
    throw Error();
  const picture = await createImageBitmap(file);
  try {
    const canvas = document.createElement("canvas");
    const ratio = Math.min(1, 1280 / Math.max(picture.width, picture.height));
    canvas.width = Math.max(1, Math.round(picture.width * ratio));
    canvas.height = Math.max(1, Math.round(picture.height * ratio));
    const context = canvas.getContext("2d");
    if (!context) throw Error();
    context.drawImage(picture, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.87);
  } finally {
    picture.close();
  }
}
