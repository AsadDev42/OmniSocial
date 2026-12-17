# Explicit service-address check

Compare the field's normalized value with the currently saved base address. If they differ, erase earlier readiness facts, suppress its dashboard link, and make Save and check the next action. Changing the address invalidates an in-flight result. Returning to the saved normalized address enables retry but does not automatically contact it or restore its old result. Existing readiness is an HTTP service health claim only; it does not verify a workspace binding, provider number, or delivery.
