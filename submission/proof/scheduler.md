# Proof: the handover runs on its own at the scheduled time

`scripts/edge_cases.py clock` raised LVG-7 with a last working day already past (Fri 18 Dec), and an admin
scheduled it (for Fri 18 Dec, 5:30 pm New York time). Nobody pressed "Run now". The five-minute scheduled
trigger found it due and queued the run; the queue consumer re-checked Ryan, handed over 11 things and
verified each one.

```
INFO    2026-12-21T07:15:12.119Z cb08f3dd-990c-4f68-b395-e8546ecaa279 scheduler: 1 handover due
INFO    2026-12-21T07:15:25.891Z 3c04d2ae-f31f-447b-a594-063b2237bc4e run 66820 (scheduled): handed-over, 13448 ms
```

History on the request (from the plan Last Day keeps):

```
07:11 Scheduled by <admin> for Fri 18 Dec at 5:30 pm New York time
07:15 Scheduled handover started
07:15 Checked again: nothing new
07:15 Handover ran: 11 handed over and checked
```
