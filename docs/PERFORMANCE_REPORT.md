# Performance report

The last controlled comparison used the Run 4 local production build and Chrome. See the per-route table and method in [PROGRESS.md](PROGRESS.md). Login JS transfer reduced from 200.0 to 149.6 KiB; Dashboard and Machine each transferred about 10 KiB more. Local LCP for Dashboard changed from 156 to 96 ms and Machine from 496 to 364 ms. CLS stayed at zero for both and Login.

Run 5 adds request-specific nonces, so app pages render dynamically. Hosted machine history uses indexed owner, machine and timestamp queries. The new device-key table has a primary key on machine_id and serializes changes per enrolled machine. There is no post-Run-5 controlled latency or load measurement.
