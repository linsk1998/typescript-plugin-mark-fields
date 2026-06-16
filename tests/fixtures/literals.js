class Bar {
    static {
        this.prototype['foo-bar'] = undefined;
        this.prototype[0] = undefined;
        this.prototype['baz'] = undefined;
    }
    'foo-bar';
    0;
    'baz';
}
export {};
