# Keep client groups with their workspace

Trace Team workspace change through the existing authorized group list into Calendar, Queue and the Channels selector. Clear the previous selected group immediately; do not infer the same group in another workspace. Show loading or a retry when the new list is not available, and ignore delayed responses. Keep hosted groups out of the local group store. Test with two fictional workspaces, a delayed response, recovery after an error, and returning to the browser-only group list. Preserve permissions, layout, tokens and publishing behavior.
