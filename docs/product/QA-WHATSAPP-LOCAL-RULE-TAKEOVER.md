# WhatsApp local rule rehearsal under takeover

Before: WhatsApp → Local practice → a fictional conversation with Test takeover on still previewed an automatic reply as if it could run. Reproduced at 320, 390 and 1440px.

After: the rule tester identifies the selected fictional conversation. Test takeover blocks a would-be response. Changing the conversation or its takeover clears the earlier result without erasing the rule text. Resume makes the preview usable again; rule pause still blocks independently. A standalone fictional preview remains available when no conversation is selected. The signed-in workspace rule editor does not inherit this local context.

The Chromium fixture exercised both test conversations, takeover/resume, reload, rule pause, a long name at phone width, and an empty local history. Testing and Preview made no API requests or message writes. This patch does not implement a runner, arm a rule, or change delivery, consent, shared draft APIs, or the hosted companion.
