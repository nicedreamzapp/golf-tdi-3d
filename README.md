# 2015 Golf TDI repair guide in 3D

I built this for my own 2015 VW Golf TDI. Pick a job, and the car comes apart one step at a time, with the bolts, the sockets and the torque for each step.

**Open it:** https://ineedhemp.com/golf-tdi/

It has 16 jobs so far: front brakes, front suspension, steering, wheels, exhaust, radiator, coolant, oil and the air, fuel and cabin filters. Press Play and any job runs like a video. You can also pull the whole car apart and tap any part to see what it does and what holds it on.

## Which car it fits

The US 2015 Golf 2.0 TDI, engine code CRUA, front wheel drive, hatchback or SportWagen. Pick yours at the top, with or without the sunroof. Brake size, strut size and some bolts change between cars, and the guide says so where it matters.

## Before you use it on a real car

Check every torque against the current VW repair manual. The part shapes are drawn by eye, and values I could not confirm are marked. Each part links to where its numbers came from. This is an independent project, not affiliated with Volkswagen.

## Run it yourself

`python3 tools/build.py` puts everything into one file, `golf-tdi.html`. Open it in any browser, no internet needed.

## Next

The rear axle. VW gave the TDI a torsion beam, and I had drawn the multi-link one from the gas car, so the five rear jobs are down until they are right. Then more engine jobs.

Found a wrong number? Open an issue with your source and I'll fix it.

## License

MIT. The 3D engine is [three.js](https://threejs.org), also MIT.
