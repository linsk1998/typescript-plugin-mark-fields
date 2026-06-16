import ts = require('typescript');

interface FieldInfo {
	name: ts.Expression;
	computed: boolean;
}

/** 检查成员是否有 static 修饰符 */
function isStatic(member: ts.ClassElement): boolean {
	if(!member.modifiers) return false;
	return member.modifiers.some((m) => m.kind === ts.SyntaxKind.StaticKeyword);
}

/** 收集非 static 的 class property，返回 key 和 computed 标记 */
function collectFields(members: ts.NodeArray<ts.ClassElement>): FieldInfo[] {
	const fields: FieldInfo[] = [];
	for(const member of members) {
		if(!ts.isPropertyDeclaration(member)) continue;
		if(isStatic(member)) continue;

		if(ts.isComputedPropertyName(member.name)) {
			fields.push({ name: member.name.expression, computed: true });
		} else if(ts.isIdentifier(member.name)) {
			fields.push({ name: member.name, computed: false });
		} else if(ts.isStringLiteral(member.name)) {
			fields.push({ name: member.name, computed: true });
		} else if(ts.isNumericLiteral(member.name)) {
			fields.push({ name: member.name, computed: true });
		}
	}
	return fields;
}

/** 根据收集的字段信息生成 static {} 块 */
function createStaticBlock(fields: FieldInfo[]): ts.ClassStaticBlockDeclaration {
	const statements = fields.map((f) => {
		// this.prototype
		const prototypeAccess = ts.factory.createPropertyAccessExpression(
			ts.factory.createThis(),
			ts.factory.createIdentifier('prototype'),
		);

		// this.prototype[key] 或 this.prototype.key
		const memberAccess = f.computed
			? ts.factory.createElementAccessExpression(prototypeAccess, f.name)
			: ts.factory.createPropertyAccessExpression(prototypeAccess, f.name as ts.Identifier);

		// this.prototype[key] = undefined
		const assignment = ts.factory.createAssignment(
			memberAccess,
			ts.factory.createIdentifier('undefined'),
		);

		return ts.factory.createExpressionStatement(assignment);
	});

	return ts.factory.createClassStaticBlockDeclaration(
		ts.factory.createBlock(statements, true),
	);
}

function transformerFactory(program: ts.Program, options = {}): ts.TransformerFactory<ts.SourceFile> {
	return (context: ts.TransformationContext) => {
		function visit(node: ts.Node): ts.Node {
			if(ts.isClassDeclaration(node) || ts.isClassExpression(node)) {
				return transformClass(node);
			}
			return ts.visitEachChild(node, visit, context);
		}

		function transformClass(node: ts.ClassDeclaration | ts.ClassExpression): ts.ClassDeclaration | ts.ClassExpression {
			const fields = collectFields(node.members);
			if(fields.length === 0) {
				return node;
			}

			const staticBlock = createStaticBlock(fields);
			// 把 static {} 插到 class body 最前面
			const newMembers = ts.factory.createNodeArray([staticBlock, ...node.members]);

			if(ts.isClassDeclaration(node)) {
				return ts.factory.updateClassDeclaration(
					node,
					node.modifiers,
					node.name,
					node.typeParameters,
					node.heritageClauses,
					newMembers,
				);
			} else {
				return ts.factory.updateClassExpression(
					node,
					node.modifiers,
					node.name,
					node.typeParameters,
					node.heritageClauses,
					newMembers,
				);
			}
		}

		return (sourceFile: ts.SourceFile) => {
			return ts.visitNode(sourceFile, visit) as ts.SourceFile;
		};
	};
}

transformerFactory.default = transformerFactory;
export = transformerFactory;
