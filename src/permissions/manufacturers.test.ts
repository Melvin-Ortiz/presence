import { detectManufacturer } from './manufacturers';

describe('detectManufacturer', () => {
  it.each([
    ['samsung', 'samsung'],
    ['Xiaomi', 'xiaomi'],
    ['Redmi', 'xiaomi'],
    ['POCO', 'xiaomi'],
    ['motorola', 'motorola'],
    ['HUAWEI', 'huawei'],
    ['HONOR', 'huawei'],
    ['OnePlus', 'oneplus'],
    ['OPPO', 'oneplus'],
    ['Google', 'pixel'],
    ['Nokia', 'other'],
    [null, 'other'],
    [undefined, 'other'],
  ])('%s → %s', (input, expected) => {
    expect(detectManufacturer(input)).toBe(expected);
  });
});
