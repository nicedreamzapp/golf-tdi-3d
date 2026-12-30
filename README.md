# 2015 Golf TDI repair guide in 3D

I built this for my own 2015 VW Golf TDI. Pick a job, and the car comes apart one step at a time, with the bolts, the sockets and the torque for each step.

**Open it:** https://ineedhemp.com/golf-tdi/

It has 24 jobs so far: front and rear brakes, front suspension, rear shocks and springs, wheel bearings, steering, wheels, exhaust, radiator, coolant, oil, DSG fluid, the air, fuel and cabin filters, a rear torsion bar and an intake. Press Play and any job runs like a video. You can also pull the whole car apart and tap any part to see what it does and what holds it on.

**Track build:** for track use only. Five steps at the top of the job list: tunes, grip, weight, DSG clutches and a big turbo, with parts, prices, power figures and what I could not confirm.

**Rally build:** for off-road rally use only. Five steps: safety, protection, lift, tires and drive.

All emissions parts stay on the car in both builds. I found no tune with a California (CARB) order for this car.

## Inspired by

[Garage](https://github.com/iprotsiuk/garage) by [iprotsiuk](https://github.com/iprotsiuk), free 3D repair guides that started with a 2005 Mazdaspeed Miata. Seeing that project is why this one exists. If you want a guide for another car, go look there.

## Which car it fits

The US 2015 Golf 2.0 TDI, engine code CRUA, front wheel drive, hatchback or SportWagen. Pick yours at the top, with or without the sunroof. Brake size, strut size and some bolts change between cars, and the guide says so where it matters.

## Before you use it on a real car

Check every torque against the current VW repair manual. Both bodies are measured from photos of real cars, mostly from Wikimedia Commons ([hatchback](https://commons.wikimedia.org/wiki/Category:Volkswagen_Golf_VII_5-door_hatchback), [SportWagen](https://commons.wikimedia.org/wiki/Category:Volkswagen_Golf_VII_Variant)). Checked against one more SportWagen photo, its body was off by roughly 1 to 2 cm on average, and most at the front fender. The exact figure depends on the lens assumed for that photo, and the photo also led to a small hood fix, so it is not a fully independent test. The other part shapes are drawn by eye, and values I could not confirm are marked. Each part links to where its numbers came from. This is an independent project, not affiliated with Volkswagen.

## Run it yourself

`python3 tools/build.py` puts everything into one file, `golf-tdi.html`. Open it in any browser, no internet needed.

## Next

More engine jobs.

Found a wrong number? Open an issue with your source and I'll fix it.

## License

MIT. The 3D engine is [three.js](https://threejs.org), also MIT.
