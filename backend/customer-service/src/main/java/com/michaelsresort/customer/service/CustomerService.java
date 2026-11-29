package com.michaelsresort.customer.service;

import com.michaelsresort.customer.dto.*;
import com.michaelsresort.customer.model.Customer;
import com.michaelsresort.customer.repository.CustomerRepository;
import jakarta.annotation.PostConstruct;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
public class CustomerService {

    private final CustomerRepository customerRepository;

    public CustomerService(CustomerRepository customerRepository) {
        this.customerRepository = customerRepository;
    }

    @PostConstruct
    public void seedInitialCustomers() {
        // Purge legacy demo customer profiles so only real customer accounts exist
        List<String> demoEmails = List.of("maria.santos@gmail.com", "carlos.mendoza@yahoo.com", "arlene.cruz@outlook.com");
        customerRepository.findAll().forEach(c -> {
            if (c.getEmail() != null && demoEmails.contains(c.getEmail().toLowerCase())) {
                customerRepository.delete(c);
            }
        });
    }

    public List<CustomerDto> getAllCustomers(String search) {
        return customerRepository.findAllByOrderByCreatedAtDesc().stream()
                .filter(c -> {
                    if (search != null && !search.isBlank()) {
                        String s = search.toLowerCase().trim();
                        boolean match = (c.getCustomerRef() != null && c.getCustomerRef().toLowerCase().contains(s)) ||
                                        (c.getName() != null && c.getName().toLowerCase().contains(s)) ||
                                        (c.getPhone() != null && c.getPhone().contains(s)) ||
                                        (c.getEmail() != null && c.getEmail().toLowerCase().contains(s)) ||
                                        (c.getAddress() != null && c.getAddress().toLowerCase().contains(s));
                        if (!match) return false;
                    }
                    return true;
                })
                .map(CustomerDto::new)
                .collect(Collectors.toList());
    }

    public Optional<CustomerDto> getCustomerByRef(String ref) {
        return customerRepository.findByCustomerRef(ref).map(CustomerDto::new);
    }

    @Transactional
    public Optional<CustomerDto> updateCustomer(String ref, UpsertCustomerRequest req) {
        return customerRepository.findByCustomerRef(ref).map(c -> {
            if (req.getName() != null && !req.getName().isBlank()) c.setName(req.getName().trim());
            if (req.getPhone() != null) c.setPhone(req.getPhone().trim());
            if (req.getEmail() != null) c.setEmail(req.getEmail().trim());
            if (req.getAddress() != null) c.setAddress(req.getAddress().trim());
            if (req.getStatus() != null && !req.getStatus().isBlank()) c.setStatus(req.getStatus().trim());
            return new CustomerDto(customerRepository.save(c));
        });
    }

    @Transactional
    public boolean deleteCustomer(String ref) {
        return customerRepository.findByCustomerRef(ref).map(c -> {
            customerRepository.delete(c);
            return true;
        }).orElse(false);
    }

    @Transactional
    public void purgeAllCustomers() {
        customerRepository.deleteAll();
    }

    @Transactional
    public CustomerDto upsertCustomer(UpsertCustomerRequest req) {
        String email = req.getEmail() != null ? req.getEmail().trim() : "";
        boolean isGenericWalkInEmail = email.isEmpty()
                || "walkin@guest.com".equalsIgnoreCase(email)
                || "walkin@michaelsresort.com".equalsIgnoreCase(email);

        Optional<Customer> existing = Optional.empty();
        if (!isGenericWalkInEmail) {
            existing = customerRepository.findByEmailIgnoreCase(email);
        }
        if (existing.isEmpty() && req.getPhone() != null && !req.getPhone().isBlank()) {
            existing = customerRepository.findByPhone(req.getPhone().trim());
        }

        Customer customer;
        if (existing.isPresent()) {
            customer = existing.get();
            customer.setName(req.getName());
            if (req.getPhone() != null && !req.getPhone().isBlank()) customer.setPhone(req.getPhone().trim());
            if (!isGenericWalkInEmail) customer.setEmail(email);
            if (req.getAddress() != null && !req.getAddress().isBlank()) customer.setAddress(req.getAddress().trim());
            if (req.getBookingDate() != null || req.getSpentAmount() != null) {
                customer.setTotalBookings(customer.getTotalBookings() + 1);
            }
            if (req.getSpentAmount() != null) {
                customer.setTotalSpent(customer.getTotalSpent() + req.getSpentAmount());
            }
            if (req.getBookingDate() != null) {
                customer.setLastBookingDate(req.getBookingDate());
            }
        } else {
            long seq = customerRepository.count() + 1;
            String custRef = String.format("CUST-%03d", seq);
            while (customerRepository.findByCustomerRef(custRef).isPresent()) {
                seq++;
                custRef = String.format("CUST-%03d", seq);
            }

            String safeEmail = isGenericWalkInEmail
                    ? ("walkin." + (req.getPhone() != null ? req.getPhone().replaceAll("\\D", "") : seq) + "@guest.michaelsresort.com")
                    : email;

            customer = new Customer();
            customer.setCustomerRef(custRef);
            customer.setUserId(req.getUserId());
            customer.setName(req.getName());
            customer.setEmail(safeEmail);
            customer.setPhone(req.getPhone());
            customer.setAddress(req.getAddress() != null ? req.getAddress() : "Metro Manila / Rizal");
            customer.setTotalBookings(req.getBookingDate() != null || req.getSpentAmount() != null ? 1 : 0);
            customer.setTotalSpent(req.getSpentAmount() != null ? req.getSpentAmount() : 0.0);
            customer.setLastBookingDate(req.getBookingDate());
            customer.setStatus("Active Customer");
        }

        return new CustomerDto(customerRepository.save(customer));
    }
}
