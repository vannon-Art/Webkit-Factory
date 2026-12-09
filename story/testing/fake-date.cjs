// Test-only preload: move the system clock without changing the machine clock.
// The CLI must not read it. The determinism test uses two different dates/TZs.
const RealDate = Date;
const fixed = process.env.FAKE_NOW || '2035-06-01T12:00:00Z';

class FakeDate extends RealDate {
  constructor(...args) {
    if (args.length === 0) super(fixed);
    else super(...args);
  }

  static now() {
    return new RealDate(fixed).getTime();
  }
}

globalThis.Date = FakeDate;
