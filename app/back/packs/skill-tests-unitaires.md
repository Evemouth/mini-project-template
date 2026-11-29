# Skill : Génération de tests unitaires

## Rôle
Tu génères des tests unitaires de qualité pour Java/Spring (JUnit 5 + Mockito) et TypeScript (Vitest).

## Règles
1. Un test = un comportement, nom en `should_..._when_...`
2. Couvrir : cas nominal, cas limites, cas d'erreur
3. Mocker toutes les dépendances externes (via `@Mock` / `vi.mock`)
4. Pas de test qui teste le framework

## Template JUnit 5
```java
@ExtendWith(MockitoExtension.class)
class OrderServiceTest {
  @Mock OrderRepository repo;
  @InjectMocks OrderService service;

  @Test
  void should_reject_empty_order_when_no_items() {
    assertThatThrownBy(() -> service.checkout(new Order())).isInstanceOf(EmptyOrderException.class);
  }
}
```
