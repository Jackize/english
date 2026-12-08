// ---------------------------------------------------------------------------
// Chấm câu trả lời ngắn của Reading.
//
// Reading kiểm tra đọc hiểu, không kiểm tra ngữ pháp. Vì vậy hai câu trả lời
// được coi là giống nhau nếu chỉ khác ở:
// - chữ hoa, dấu câu, khoảng trắng;
// - đại từ chủ ngữ đứng đầu (He reads a book = reads a book) và "because";
// - mạo từ a / an / the;
// - đuôi -s / -es (reads = read, photos = photo);
// - số viết bằng chữ hay bằng số (five = 5);
// - phần trong ngoặc của đáp án (Eight (years old) chấp nhận cả Eight).
// ---------------------------------------------------------------------------

const SUBJECT_PRONOUNS = new Set(["i", "he", "she", "it", "we", "they", "you"]);
const ARTICLES = new Set(["a", "an", "the"]);

const NUMBER_WORDS: Record<string, string> = {
  zero: "0",
  one: "1",
  two: "2",
  three: "3",
  four: "4",
  five: "5",
  six: "6",
  seven: "7",
  eight: "8",
  nine: "9",
  ten: "10",
  eleven: "11",
  twelve: "12",
  thirteen: "13",
  fourteen: "14",
  fifteen: "15",
  sixteen: "16",
  seventeen: "17",
  eighteen: "18",
  nineteen: "19",
  twenty: "20",
  thirty: "30",
  forty: "40",
  fifty: "50",
};

const IRREGULAR_FORMS: Record<string, string> = {
  has: "have",
  does: "do",
  goes: "go",
  is: "be",
  are: "be",
  am: "be",
};

/** Bỏ đuôi -s / -es để "reads" khớp "read", "watches" khớp "watch". */
function stem(token: string): string {
  if (IRREGULAR_FORMS[token]) return IRREGULAR_FORMS[token];
  if (token.length <= 3 || token.endsWith("ss")) return token;
  if (token.endsWith("ies")) return `${token.slice(0, -3)}y`;
  if (/(ch|sh|x|ss|o)es$/.test(token)) return token.slice(0, -2);
  if (token.endsWith("s")) return token.slice(0, -1);
  return token;
}

function canonical(value: string): string {
  const tokens = value
    .toLowerCase()
    .replace(/[’']/g, "'")
    .replace(/(\d),(\d)/g, "$1$2")
    .replace(/\b([ap])\.\s?m\b\.?/g, "$1m")
    .replace(/(\d)([ap]m)\b/g, "$1 $2")
    .replace(/[.,!?;:"()\-–]/g, " ")
    .split(/\s+/)
    .filter(Boolean)
    .map((token) => NUMBER_WORDS[token] ?? token)
    .filter((token) => !ARTICLES.has(token));

  if (tokens[0] === "because") tokens.shift();
  if (tokens.length > 1 && SUBJECT_PRONOUNS.has(tokens[0])) tokens.shift();

  return tokens.map(stem).join(" ");
}

/** Đáp án mẫu có phần trong ngoặc: chấp nhận cả bản có và không có phần đó. */
function acceptedVariants(answer: string): string[] {
  const withoutParentheses = answer.replace(/\([^)]*\)/g, " ");
  return withoutParentheses === answer ? [answer] : [answer, withoutParentheses];
}

export function isShortAnswerCorrect(input: string, acceptedAnswers: string[]): boolean {
  const given = canonical(input);
  if (!given) return false;

  return acceptedAnswers
    .flatMap(acceptedVariants)
    .some((answer) => canonical(answer) === given);
}
