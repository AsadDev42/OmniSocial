# Design Reference — Pinterest se inspiration

Asad ki hidayat (2026-12-12): design ki reference Pinterest se ho.
Ye copy nahi hai. Pinterest par jo patterns bar bar nazar aye, un mein se
jo OmniSocial ke kaam ke thay wo apnay design system (design-tokens.css)
ke andar liye gaye. Rang, type aur spacing wohi puranay tokens hain.

## Kya dekha

Pinterest ke idea/board pages parh kar patterns nikaale gaye:

- Social media dashboard: https://www.pinterest.com/ideas/social-media-dashboard/906018975374/
- Digital dashboard with analytics: https://www.pinterest.com/ideas/digital-dashboard-with-analytics/907611378588/
- Dark UI design: https://id.pinterest.com/ideas/dark-ui-design/959118154457/
- Calendar app interface design: https://www.pinterest.com/ideas/calendar-app-interface-design/930946568287/
- Dashboard navigation design: https://id.pinterest.com/ideas/dashboard-navigation-design/950943503959/
- Social media UI design: https://fr.pinterest.com/ideas/social-media-ui-design/951698735015/
- Timeline scheduler pin: https://uk.pinterest.com/pin/timeline-view-task-management-dashboard--193795590209580225/

Note: pins ki tasveerein text mein nahi aati, is liye patterns board
titles, related interests aur Pinterest ke apnay mashhoor UI andaaz se
liye gaye hain. Kisi pin ka design copy nahi kiya gaya.

## Patterns jo liye

1. **Pill actions** — Pinterest ke buttons aur filter chips gol (pill)
   hotay hain. OmniSocial mein primary/ghost buttons, platform chips,
   preview tabs aur nav rows pill kar diye. Pehle sab 8px radius tha,
   jo zyada daftar jaisa lagta tha.
2. **Search pehle** — Pinterest mein search sab se upar aur gol hota hai.
   Command palette wala button aur queue search pill shape mein, raised
   surface par, taake ankh pehle wahi jaye.
3. **Soft visual cards** — pins naram konon (baray radius) walay cards
   hotay hain, hairline rows nahi. Queue/accounts/outreach ki rows ab
   halki border walay cards hain, hover par aik qadam uthti hain.
   Dashboard ke numbers bhi KPI cards mein hain, jaise analytics pins mein
   bara number, neeche chhota label.
4. **Calendar board jaisa** — calendar pins mein din alag alag naram
   khaanay hotay hain, jaali (hairline grid) nahi. Calendar ke din ab
   gap ke saath alag cards hain, aaj ka din violet border se, aur post
   chip chhoti gol patti ki shakal mein. Website ka mini calendar bhi
   waisa hi.
5. **Preview pin jaisa** — post preview ab 20px radius wala card hai,
   media ka kona bhi naram, jaise pin close-up mein tasveer sab se bari
   cheez hoti hai.
6. **Khali jagah bhi card** — empty state ab dashed border wala naram
   card hai, beech mein agla qadam, jaise khali board par pehli pin
   laganay ki dawat hoti hai.

## Kya nahi liya, aur kyun

- **Masonry (oonch neech) grid** — Pinterest ki pehchan hai, lekin queue
  aur calendar mein tartib (date/order) sab se ahem hai. Masonry tartib
  tor deta, is liye nahi liya.
- **Pinterest ka laal rang** — humara aik hi accent violet hai. Doosra
  brand rang laana design system tor deta.
- **Hover par Save jaisay overlay buttons** — post par actions pehle se
  saaf nazar atay hain (Copy, Edit, Status). Chhupay hue hover buttons
  mobile par kaam nahi kartay.
- **Tasveer-bhari feed** — OmniSocial operator tool hai, caption aur
  waqt pehle hai, tasveer preview mein hai. Feed jaisa bhara layout
  messy ho jata, jo Asad ki saaf hidayat ke khilaf hai.
- **Barabar cards ki marketing grid** — ye AI slop hai, pehle hi hataya
  ja chuka hai. Cards sirf wahan hain jahan asal cheez (post, number,
  din) hai.

## Kahan apply hua

- Tool `index.html`: pill buttons/nav/search, KPI cards, row cards,
  calendar day cards + chips, preview radius, empty state.
- Website `website/index.html`: pill buttons/demo tabs, preview 24px
  radius + halki shadow, queue rows hover card, mini calendar day cards,
  FAQ hover.
- Tokens nahi badlay: wohi graphite, wohi violet accent, wohi type aur
  4pt spacing. Light theme par bhi wohi layer kaam karti hai kyunke sab
  rang tokens se atay hain.
