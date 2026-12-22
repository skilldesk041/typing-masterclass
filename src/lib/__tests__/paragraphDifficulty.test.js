import { getParagraphForDuration, getShuffledParagraph, PARAGRAPH_LIBRARY } from '../../constants/theme.js';

const easyParagraphs = PARAGRAPH_LIBRARY.filter(paragraph => paragraph.difficulty === 'easy');
if (!easyParagraphs.length) throw new Error('Expected the paragraph library to include easy passages.');

for (let iteration = 0; iteration < 25; iteration++) {
    const shuffled = getShuffledParagraph({ difficulty: 'easy' });
    if (!easyParagraphs.some(paragraph => paragraph.text === shuffled)) {
        throw new Error('Easy shuffle returned a passage with a different difficulty.');
    }
}

const generated = getParagraphForDuration({ durationSeconds: 60, difficulty: 'easy' });
let remaining = generated;
while (remaining) {
    const matchingParagraph = easyParagraphs.find(paragraph => remaining.startsWith(paragraph.text));
    if (!matchingParagraph) throw new Error('Generated easy passage contains text from another difficulty.');
    remaining = remaining.slice(matchingParagraph.text.length).trimStart();
}

console.log('✅ Easy shuffle and generated passage difficulty checks passed.');
