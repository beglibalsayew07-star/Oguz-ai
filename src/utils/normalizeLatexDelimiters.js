export default function normalizeLatexDelimiters(markdown) {
  let fenceCharacter = null;
  let fenceLength = 0;
  let inlineCodeLength = 0;
  let normalized = '';

  for (const line of markdown.match(/.*(?:\r?\n|$)/g) || []) {
    if (!line) continue;

    const fence = line.match(/^ {0,3}(`{3,}|~{3,})/);
    if (fenceCharacter) {
      normalized += line;
      if (
        fence
        && fence[1][0] === fenceCharacter
        && fence[1].length >= fenceLength
        && new RegExp(`^ {0,3}${fenceCharacter === '`' ? '`' : '~'}{${fenceLength},}[ \\t]*\\r?$`).test(line.trimEnd())
      ) {
        fenceCharacter = null;
        fenceLength = 0;
      }
      continue;
    }
    if (fence) {
      fenceCharacter = fence[1][0];
      fenceLength = fence[1].length;
      normalized += line;
      continue;
    }

    let lineContent = '';
    for (let index = 0; index < line.length; index += 1) {
      if (line[index] === '`') {
        let runLength = 1;
        while (line[index + runLength] === '`') runLength += 1;

        if (!inlineCodeLength) {
          inlineCodeLength = runLength;
          lineContent += '`'.repeat(runLength);
          index += runLength - 1;
          continue;
        }
        if (inlineCodeLength === runLength) {
          inlineCodeLength = 0;
          lineContent += '`'.repeat(runLength);
          index += runLength - 1;
          continue;
        }
      }

      const character = line[index];
      const nextCharacter = line[index + 1];
      if (!inlineCodeLength && character === '\\' && line[index - 1] !== '\\') {
        if (nextCharacter === '(' || nextCharacter === ')') {
          lineContent += '$';
          index += 1;
          continue;
        }
        if (nextCharacter === '[' || nextCharacter === ']') {
          lineContent += '$$';
          index += 1;
          continue;
        }
      }
      lineContent += character;
    }
    normalized += lineContent;
  }

  return normalized;
}
