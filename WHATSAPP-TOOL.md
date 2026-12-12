# WhatsApp automation tool

OmniSocial ke saath `whatsapp-tool/` folder aata hai. Ye alag chalne wala tool hai
(apna `package.json`, apni build aur tests) jo business WhatsApp number ko official
Meta Cloud API se chalata hai. Isay Candy store ke project se liya gaya hai aur OmniSocial
ke liye adjust kiya gaya hai.

## OmniSocial ke andar kya hai

- Tool mein **WhatsApp** section hai (sidebar, Ctrl K, aur mobile ke "Aur" sheet mein).
- Wo tool ka address yaad rakhta hai (default `http://localhost:4000`) aur `GET /ready` parh kar
  batata hai: chal raha hai ya nahi, Test mode hai ya Live, database kaisa hai.
- "Dashboard kholo" button tool ka apna dashboard kholta hai.
- OmniSocial tool ka koi data apne paas nahi rakhta. Chats, orders aur settings sirf WhatsApp
  tool ke apne database mein rehte hain.

## Chalane ke steps

```bash
cd whatsapp-tool
npm install
npm run build
cp apps/api/.env.example apps/api/.env   # OWNER_EMAIL, OWNER_PASSWORD, JWT_SECRET bharo
npm start                                # dashboard: http://localhost:4000
```

`#` wala password `.env` mein double quotes ke andar likho. Database ke baghair tool memory mein
chalta hai (restart par data jata hai), asal use ke liye `DATABASE_URL` do.

## Test mode aur Live mode

Jab tak Meta ke credentials nahi lagte, tool **Test mode** mein chalta hai: poora app chalta hai
lekin koi asal message nahi jata. Dashboard ke Settings mein number connect karo (Phone number ID,
access token, app secret), phir Meta ke webhook mein dashboard ka Callback URL aur Verify token
lagao. Poore steps `whatsapp-tool/README.md` aur `whatsapp-tool/docs/DEPLOY.md` mein hain.

## Hosted OmniSocial se status dikhana

Browser sirf wohi cross-origin parhne deta hai jo server allow kare. Tool sirf `GET /health` aur
`GET /ready` par CORS deta hai (in mein token ya customer data nahi hota), aur sirf localhost ya
`STATUS_CORS_ORIGINS` mein likhe origin ke liye. Hosted OmniSocial ka address wahan likho, maslan
`STATUS_CORS_ORIGINS=https://asaddev42.github.io`. Login, inbox, orders aur settings par CORS nahi.

## Ye kya nahi hai

- GitHub Pages par nahi chalta. Pages sirf OmniSocial ka static tool dikhata hai; WhatsApp tool
  ko Node server chahiye (apna computer, VPS, Docker, ya Prisma Compute/Render).
- Store ka connection optional hai. Bina store ke tool test products dikhata hai.
- `render.yaml` is repo mein nahi hai (wo Candy store ke repo ke root par tha). Render par chalana ho
  to `whatsapp-tool/Dockerfile` se Docker web service banao.

## Tests

```bash
cd whatsapp-tool
npm run typecheck
npm test        # 198 tests
npm run smoke   # end-to-end, test mode, koi secret nahi
```
