## Approach
Check the existing draft fault after requesting autosave. If a draft write fails, restore the prior form value without attempting another write, refresh its preview, and use clear feedback. Successful append and replace use the existing storage implementation.
