/**
 * Montblanc penne og tilbehør fra den nuværende webshop (hentet 21.12.2026). Varenumre og priser er webshoppens.
 * Webshoppen bruger varenummeret som navn; navnene her er samlet af webshoppens egne oplysninger (kollektion, pennetype, beskrivelse).
 * Kun varer, der ikke er meldt udsolgt i webshoppen, er med (98 udsolgte penne er udeladt).
 *
 * Format pr. linje: penne eller tilbehoer | gammelt produkt-id | navn dansk | navn engelsk | varenr. | pris DKK
 * Billedet ligger i public/billeder/shop/montblanc/<varenr>.webp
 */
export const PENS_RAW = `
penne|2471|Meisterstück Classique kuglepen, sort med forgyldte detaljer|Meisterstück Classique ballpoint pen, black with gold-coated details|MB132453|4075
penne|2474|Meisterstück Classique rollerball, sort med forgyldte detaljer|Meisterstück Classique rollerball, black with gold-coated details|MB132457|4700
penne|2473|Meisterstück Classique kuglepen, sort med rosaforgyldte detaljer|Meisterstück Classique ballpoint pen, black with rose gold-coated details|MB132488|4075
penne|2472|Meisterstück Classique fyldepen, sort med rosaforgyldte detaljer|Meisterstück Classique fountain pen, black with rose gold-coated details|MB132485|6350
penne|2478|Meisterstück Classique kuglepen, sort med platinbelagte detaljer|Meisterstück Classique ballpoint pen, black with platinum-coated details|MB132491|4310
penne|2476|Meisterstück Classique rollerball, bordeauxrød|Meisterstück Classique rollerball, burgundy red|MB133007|5330
penne|2479|Meisterstück LeGrand kuglepen, sort med rosaforgyldte detaljer|Meisterstück LeGrand ballpoint pen, black with rose gold-coated details|MB132482|4545
penne|2480|Meisterstück LeGrand rollerball, sort med platinbelagte detaljer|Meisterstück LeGrand rollerball, black with platinum-coated details|MB132451|5170
penne|2475|PIX kuglepen, blå|PIX ballpoint pen, blue|MB132288|2665
penne|2477|PIX kuglepen, sort|PIX ballpoint pen, black|MB132495|2665
tilbehoer|290|2 refiller til kuglepen, fin, Mystery Black|2 ballpoint pen refills, fine, Mystery Black|116189|200
tilbehoer|291|2 refiller til kuglepen, medium, Mystery Black|2 ballpoint pen refills, medium, Mystery Black|116190|200
tilbehoer|292|2 refiller til kuglepen, bred, Mystery Black|2 ballpoint pen refills, broad, Mystery Black|116191|200
tilbehoer|293|2 refiller til kuglepen, fin, Pacific Blue|2 ballpoint pen refills, fine, Pacific Blue|116212|200
tilbehoer|294|2 refiller til kuglepen, medium, Pacific Blue|2 ballpoint pen refills, medium, Pacific Blue|116213|200
tilbehoer|295|2 refiller til kuglepen, bred, Pacific Blue|2 ballpoint pen refills, broad, Pacific Blue|116214|200
tilbehoer|296|2 refiller til rollerball, fin, Mystery Black|2 rollerball refills, fine, Mystery Black|105162|200
tilbehoer|297|2 refiller til rollerball, medium, Mystery Black|2 rollerball refills, medium, Mystery Black|105158|200
tilbehoer|298|2 refiller til rollerball, fin, Pacific Blue|2 rollerball refills, fine, Pacific Blue|105163|200
tilbehoer|299|2 refiller til rollerball, medium, Pacific Blue|2 rollerball refills, medium, Pacific Blue|105159|200
`;
