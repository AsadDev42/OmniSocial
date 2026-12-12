# Connect aik baar, disconnect marzi se, team saath

Teen cheezain is file mein hain: socials aik baar connect karna, kabhi bhi
disconnect karna, aur team add karna.

## Asad ko sirf aik baar kya karna hai

1. Backend chala kar tool ki Library mein login karo (BACKEND.md dekho).
2. Connect karo section mein har platform par **Connect karo, aik baar** dabao.
3. Handle likho, maslan `@pixel_2tech`. BulkPublish ki screen khulegi.
4. Wahan us platform par aik baar approve kar do. Bas, yehi aik dafa hai.
5. Wapis OmniSocial mein OK dabao. Status **Connected hai** lag jayega.

Us ke baad bar bar login nahi mangay ga. Connection backend database mein
save rehta hai, har device se wahi status milta hai.

## Connection save kaise rehta hai

- BulkPublish mode mein asal OAuth token BulkPublish ke paas rehta hai.
  OmniSocial sirf provider reference (konsa account connect hai) save karta
  hai. Token humaray paas ata hi nahi, to leak honay ka sawal hi nahi.
- Direct OAuth mode mein access aur refresh token backend database mein
  AES-256-GCM encrypted save hotay hain. Encryption key sirf backend ki
  `.env` mein hai (`TOKEN_ENCRYPTION_KEY`). Token frontend ko kabhi wapis
  nahi bheja jata, Git mein kabhi nahi jata.
- Token ki expiry date save hoti hai. Expiry qareeb aye to scheduler khud
  refresh hook chalata hai (`BULKPUBLISH_REFRESH_URL` set ho to) aur naya
  token encrypted save kar deta hai. Tumhein kuch nahi karna.
- Refresh na ho sakay ya token expire ho jaye to sirf usi account par
  **Dobara connect karo** lag jata hai. Baqi accounts chaltay rehtay hain,
  sab ko dobara login nahi karna parta.

## Disconnect, jab marzi ho

- Connect karo section mein har connected account par **Disconnect karo**
  button hai. Confirm karo, bas.
- Backend usi waqt token delete kar deta hai, status foran
  **Connect nahi hua** ho jata hai.
- Dobara connect karna ho to wahi se **Connect karo, aik baar** dabao.
- BulkPublish mode mein wahan ja kar bhi channel remove kar dena, taake
  provider ke paas bhi access band ho jaye.

## Team add karna

Tool mein **Team** section hai. Backend login lazmi hai.

1. Workspace khud ban jata hai pehle login par. Naya banana ho to naam
   likh kar **Workspace banao**.
2. **Banda add karo** mein us ki email aur role chuno, **Invite karo**.
3. Invite token aik baar screen par ayega. Wo us bande ko bhej do
   (WhatsApp ya email se). Token database mein hash save hota hai,
   dobara nahi dikhta.
4. Wo banda apni email se backend account bana kar login kare, Team
   section mein workspace number aur token daal kar **Team join karo**.
5. Members list mein har banda role ke saath dikhta hai. Owner role
   badal sakta hai aur member hata sakta hai. Access hatatay hi band.

### Roles

| Role | Kya kar sakta hai |
|---|---|
| Owner | Sab kuch: connect/disconnect, invite, role badalna, approve |
| Admin | Connect/disconnect, invite (editor/viewer), approve, member hatana |
| Editor | Post likhna, draft aur review mein bhejna |
| Viewer | Sirf dekhna |

Approval flow: editor post likh kar **review** mein bhejta hai. Admin ya
owner dekh kar **ready** karta hai, tab schedule chalta hai. Editor khud
approve nahi kar sakta, backend rok deta hai.

## Security ka hisaab

- Tokens: encrypted at rest, frontend/Git mein kabhi nahi.
- `TOKEN_ENCRYPTION_KEY` backend `.env` mein set karo aur kabhi badlo mat.
  Key badli to puranay tokens decrypt nahi honge aur accounts dobara
  connect mangenge. Bananay ka tareeqa `backend/.env.example` mein hai.
- Audit log: kis ne kab connect, disconnect, refresh, invite, role change
  aur approve kiya, sab backend mein likha jata hai
  (`GET /api/workspaces/:id/audit`, sirf owner/admin).
- Invite token aur OAuth state database mein sirf hash save hotay hain.
- Connect/disconnect sirf owner/admin kar sakta hai, editor/viewer nahi.

## API ka khulasa

- `POST /api/connections/start` — connect shuru, provider page + state
- `POST /api/connections/complete` — approve ke baad connection save
- `GET /api/connections` — status list, token kabhi nahi
- `DELETE /api/connections/:id` — disconnect, token delete
- `POST /api/connections/:id/refresh` — token refresh hook
- `GET/POST /api/workspaces` — workspaces
- `GET /api/workspaces/:id/members` — members list
- `POST /api/workspaces/:id/invite` — email invite, token aik baar
- `POST /api/workspaces/:id/accept` — invite token se join
- `PUT/DELETE /api/workspaces/:id/members/:memberId` — role badalna, hatana
- `GET /api/workspaces/:id/audit` — audit log
