# Rewriting flagged passages in a human voice

Read this when the scan has `ai_style` findings or the user asks for a human-sounding rewrite. The rules are adapted from the humanizer skill by blader (MIT), which builds on Wikipedia's "Signs of AI writing".

## Why these patterns exist

A language model picks the choice that fits the widest range of readers. A person writes for one reader and one subject, so their choices are uneven and specific. Every pattern below is a default choice. Replace it with the specific claim.

## Procedure

1. Group `ai_style` findings by paragraph. Done when each flagged paragraph has its findings listed once.
2. Rewrite each flagged paragraph on the clean copy. Keep every fact, number, name, date, quotation and citation exactly as written. Add nothing the source does not say. When a sentence needs a detail you lack, write a plainer sentence or ask.
3. For a long flagged section, also write a shorter version that keeps every useful idea, then compare it with the original idea by idea. Keep a cut only where no idea is lost. Done when every idea of the original is either in the rewrite or dropped on purpose.
4. Show the user before and after for each paragraph. Apply after approval. Done when every flagged paragraph is rewritten or the user chose to keep it.
5. Re-run `scan`. Done when no `ai_style` finding remains on rewritten paragraphs.

## Voice

- Write the way someone who knows the subject would explain it out loud to this reader, then tidy it into the register the brief asks for. Academic text stays academic; it just loses the stiffness.
- When the user gives a writing sample, match its sentence length, punctuation and transitions, and flag any expression in the rewrite the sample would not use. The sample overrides every rule below, dashes included.
- Without a sample, academic and technical text stays neutral and plain. Essays and opinion keep the writer's stance and uncertainty.
- Arabic text gets native Arabic phrasing. Do not translate the English fixes word for word.
- Leave quotations, titles, proper names and fixed legal wording untouched.

## Patterns the scan reports

| Finding | What it is | Fix |
|---|---|---|
| not-X-but-Y contrast | The negative half names something nobody claimed, so the positive half sounds bigger. Arabic form: ليس ... بل ... | State the point directly. Keep a contrast only when it corrects a belief the reader holds. |
| stock closer | A one-line paragraph restating the one before ("That is the real win.") | Cut it, or merge a real new fact into the paragraph. |
| deep-sounding saying | "at its core", "the real question is", حجر الزاوية, بيت القصيد | Replace with the specific claim. |
| staged run-up | "Let's dive in", "Here's the thing", دعونا نغوص | Delete the run-up and start with the point. |
| argument with no one | "I'm not saying", "To be clear", a rejected option nobody proposed | Delete, or state the real claim. |
| dash used as connector | Em dash or spaced dash joining clauses | Use a period, comma, colon or parentheses, or rewrite the sentence. |
| inflated significance or sales language | "stands as", "nestled", "continues to thrive", "the future looks bright" | Keep the fact, drop the dressing, end on the last concrete fact. |
| stock AI word, several stock words in one paragraph | delve, tapestry, pivotal, underscore, showcase, intricate, vibrant; or crucial, enhance, robust, landscape together | Use the plain word the writer would say. |
| -ing rider on a plain fact | ", highlighting the importance of ..." | Keep the fact. Keep the rider only when the source supports it. |
| unnamed authority | "experts argue", "industry reports" | Name the source and what it said, or cut the claim. |
| knowledge-limit hedge | "based on available information", "maintains a low profile" | State what the sources do not show, or delete. |
| emoji or arrow decoration | Pictographs and arrows in a formal file | Remove. |
| bold label before a colon repeated down a list | Every list item opens with a bold label | Turn the list into prose when the labels carry no information. |

## Patterns the scan cannot see

Check these during the rewrite:

- Forced triads: three parallel items where the meaning has two or four. Merge, develop the strongest, or vary the structure.
- Repeated sentence openings: three sentences in a row starting with the same word. Merge them or change the subject.
- Stacked qualifiers: "could potentially arguably". Keep one qualifier, and only where the source supports doubt.
- Inflated expressions, not just inflated words: "this enables you to", "allows users to", "serves to provide" where "you can", "users can", "provides" says it. Arabic: «يتيح لك»، «يمكّنك من»، «من شأنه أن» where «يمكنك» or the verb itself says it. Simplify the whole expression, not one word in it.
- Filler transitions at the start of a sentence or paragraph: "Furthermore", "Moreover", "In addition", "It is worth noting that"; Arabic: بالإضافة إلى ذلك، علاوة على ذلك، ومن الجدير بالذكر، تجدر الإشارة إلى أن. Delete when the link is obvious. Keep a connector only when it shows a real relation (because, but, so).
- Flat rhythm: every sentence about the same length, or every sentence cut short on purpose. Let length follow how complex the thought is.
- Standalone paragraphs: each paragraph starts from zero as a self-contained statement and could be reordered without loss. Link them so each builds on the one before.
- Hidden actor: passive voice or a missing subject where the actor matters.
- Decorated headings: title case on every word, emojis, a heading repeated by the first sentence under it.
- Manufactured emphasis: every paragraph ending on the same kind of moral, a clever contrast, a dramatic line or a profound-sounding sentence. Most paragraphs should end on their last fact.
- Self-referential provenance: a sentence that explains how the document itself was produced rather than reporting a finding ("all results come from the scripts delivered with this report", "the model built in this file..."). Cut it; a reader does not need the file to vouch for itself.
- Pre-announced conclusion: an intro or opening paragraph that states the outcome before any evidence ("...and designs a controller that meets the specifications...", "...successfully demonstrates..."). Move the verdict to where the evidence supports it, or drop the claim from the intro and let the result section state it once.
- Repeated self-validation: a caption or sentence restating a check the body text just made one sentence earlier ("(confirmed by Simulink)" right after a paragraph already said the two outputs agree; "in the editor"/"in the interface" added to a screenshot caption that adds no information). Keep the validation claim once, in whichever spot actually needs it, and drop the repeat.

## Guard rails

- A pattern is a default someone may have chosen on purpose. Several together are the signal, and one lone sighting is a prompt to read the sentence, not an order to change it.
- Keep specific, odd, human details: a real place, an aside, an honest mixed feeling.
- In essays, reflections and opinion pieces, keep the small habits of everyday speech the writer uses (a short aside, a shortened phrase, a natural pause). Do not iron them out to make the text uniform. Academic and technical text stays formal.
- Removing patterns is half the job. The result must still sound like a person who has something to say.
- A labeled field that comes from the brief's own template (a cover page's "Instructor:", "Student name:", "Student ID:") or a per-item answer list the brief explicitly asks for is not a bold-label finding. Leave it as written, even when several such lines sit together.
