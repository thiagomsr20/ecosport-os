# Progressive bench lessons

Use a protected USB supply, a documented development board and a clear dry work surface. Disconnect power before changing connections. No vehicle, ECU or vehicle wiring is part of these lessons.

## 1. Observe the software path

Run the project's simulator and open the dashboard. Change a simulated value and check the source and quality labels. Record what happens when a value is unavailable. This establishes a reference before adding hardware.

## 2. Measure a low-voltage supply

Use a suitable USB breakout with clearly labeled test points and a digital multimeter. With the supply disconnected, set the meter to DC voltage and verify the leads are in COM and voltage sockets. Connect the probes to the labeled return and supply test points without shorting them. Power the breakout and compare the reading with its documented output. Disconnect after measuring. Stop if labels or meter settings are unclear.

## 3. Read a bounded analog input

Use an ADS1115 evaluation board and a potentiometer on a documented 3.3 V bench rail. Confirm both boards support 3.3 V I2C and that pull-ups go to 3.3 V. With power off, connect the potentiometer ends to the documented 3.3 V and return, and its wiper to an ADC input. Connect I2C and common return according to the board manuals. Do not use an automotive signal. Power on, read the ADC through a suitable library, and compare several positions against a meter. Record reference, gain, units and error. Disconnect if anything heats or readings exceed expected bounds.

## 4. Observe digital timing

On the same low-voltage bench only, connect a compatible logic analyzer to documented I2C clock, data and return. Check voltage compatibility before powering. Capture a read and identify start, address, acknowledgement and stop. Compare with the device datasheet. The analyzer is not a vehicle probe.

## 5. Analyze synthetic messages

Create a small synthetic capture with timestamped identifiers and changing bytes. Compare two known states, then test a hypothesis against a separate capture. Record alternative interpretations and leave unknown fields undecoded. See [protocol investigation](../reverse-engineering/README.md).

These are proposed exercises. They have not been physically executed for this project.

