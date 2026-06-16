const sym = Symbol('foo');
class Foo {
    static {
        this.prototype[sym] = undefined;
        this.prototype[Symbol.iterator] = undefined;
    }
    [sym];
    [Symbol.iterator];
}
export {};
