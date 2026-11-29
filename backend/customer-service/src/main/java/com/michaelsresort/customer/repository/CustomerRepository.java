package com.michaelsresort.customer.repository;

import com.michaelsresort.customer.model.Customer;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;
import java.util.List;

public interface CustomerRepository extends JpaRepository<Customer, Long> {
    Optional<Customer> findByCustomerRef(String customerRef);
    Optional<Customer> findByEmailIgnoreCase(String email);
    Optional<Customer> findByPhone(String phone);
    Optional<Customer> findByUserId(String userId);
    List<Customer> findAllByOrderByCreatedAtDesc();
}
