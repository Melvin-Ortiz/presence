import { moveCamera } from './camera';

type Cam = { easeTo: (o: object) => unknown };

describe('moveCamera', () => {
  it('runs the move on a mounted camera', () => {
    const easeTo = jest.fn();
    moveCamera<Cam>({ easeTo }, (c) => c.easeTo({ zoom: 3 }));
    expect(easeTo).toHaveBeenCalledWith({ zoom: 3 });
  });

  it('does nothing without a camera', () => {
    const move = jest.fn();
    moveCamera<Cam>(null, move);
    expect(move).not.toHaveBeenCalled();
  });

  it('swallows a synchronous throw of an uninitialized map', () => {
    const easeTo = () => {
      throw new Error('NativeCameraComponent ref is null');
    };
    expect(() => moveCamera<Cam>({ easeTo }, (c) => c.easeTo({}))).not.toThrow();
  });

  it('handles the rejection of a view that is gone', async () => {
    const rejection = Promise.reject(new Error('`reactTag` 9636 resolved to `view` null'));
    const unhandled = jest.fn();
    process.on('unhandledRejection', unhandled);
    moveCamera<Cam>({ easeTo: () => rejection }, (c) => c.easeTo({}));
    await new Promise((r) => setTimeout(r, 0));
    process.off('unhandledRejection', unhandled);
    expect(unhandled).not.toHaveBeenCalled();
  });
});
