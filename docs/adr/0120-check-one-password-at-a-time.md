# Check one password at a time

Status: accepted

Each Argon2id check ([ADR-0029](./0029-manage-authentication-in-the-nestjs-backend.md)) takes 64 MB while it runs, and Node ran up to four at once. On the production API (0.2 vCPU, 512 MB) a group of people signing in together could add 256 MB to the 250 MB the process already uses, enough for the platform to stop it for everyone. The login throttles do not prevent it: they count failures, and read them before the check starts.

- **One line for everything.** `argon2-password-hasher.ts` runs one hash or check at a time in each process. Login, registration, activation, recovery, password change, and account closure all use it, so nothing gets around the line. The Argon2 parameters stay as they were.
- **Why one.** The work is limited by the CPU, so two at once finish no sooner than one after another; they only take twice the memory.
- **Turns by address.** The line serves one network address after another, not one request after another. Someone who sends many waits behind themselves, and in the line delays another address by at most two checks, the one running and one more (the rest of each request still shares the CPU). People who share an address (the studio's Wi-Fi, a carrier's NAT) share its turn, which is why there is no smaller limit per address: it would turn away real people. The general limit ([ADR-0099](./0099-limit-every-request-per-credential-and-per-address.md)) still bounds how many can be waiting.
- **The wait ends.** After 15 seconds in line the answer is `429` with `Retry-After: 5`. The code is `password_checks_busy`, its own because the person did nothing wrong: sign-in and sign-up show «Danos unos segundos.» (owner, 2026-12-31), and «Demasiados intentos.» stays for failed tries. Apps older than that text show the one they have for any `429`. It is not a `503` because the mobile apps read a server failure as «it may have been saved anyway», and this password was not. A password change joins the line twice, to check the old password and to hash the new one, so it can wait up to 30 seconds. A person who closes the app while waiting leaves the check in line until its turn or its 15 seconds. The apps set no time limit of their own on these requests; one shorter than the line would hide its answer.
- **Nothing is revealed.** An unknown email is checked against the dummy hash in the same line, and the answer depends only on how long the line is. A password that was never checked does not count as a failed Login, and a sign-up turned away gives back its place in the email budget of its device and network (BE-012), because it sent nothing.
- **What it gives up.** A check takes about one second on 0.2 vCPU, so about 10 of 40 people who press «Iniciar sesión» in the same second get in on that try and the rest are asked to try again after 20 seconds. More people at once needs more CPU, not a longer line.
- **Jobs and scripts** share the line of their own process but never give up, because nobody is waiting at a screen.

The line lives in memory. A second API instance would have its own, which is right, because what it protects is the memory of each process.

Rejected: weaker Argon2 parameters, which make a stolen database easier to attack; `UV_THREADPOOL_SIZE=1`, which would also slow file, DNS, and image work and puts no limit on the wait; and counting waiting checks in PostgreSQL, which adds writes to protect something that is not shared.

## Measured

40 correct sign-ins at once, from 40 addresses, against the production image limited to 0.2 vCPU (2026-12-31):

| | Before | After |
| --- | --- | --- |
| Highest memory with 512 MB | 447 MB | 297 MB (the same as one sign-in) |
| With 400 MB, about what production has left | the process is killed, 40 of 40 fail | 11 get in, 29 are asked to try again |
| Slowest answer with 512 MB | 105 s | 23 s |
| Another address signing in during 60 from one address (its turn comes in two checks; the rest is the CPU they share) | no answer in 300 s | 15 s |

The test process rests at about 145 MB and production at about 250 MB, hence the 400 MB row.
