const sym = Symbol('foo');
class Foo {
	[sym];
	[Symbol.iterator];
}
