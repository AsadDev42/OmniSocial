## 1. Verify the flow before changing it

- [x] 1.1 Confirm missing in-app action and repeat delivery after cooldown using synthetic data only.

## 2. Implement the narrow negative resolution workflow

- [x] 2.1 Require retry explicitly in the worker and preserve a resolved record across ordinary edits.
- [x] 2.2 Bind Queue's action to the authorized and current settled attempt, with separate retry confirmation.
- [ ] 2.3 Re-run the timed backend, browser/role, branch and public static checks.
